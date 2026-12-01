package httpapi

import (
	"context"
	"database/sql/driver"
	"encoding/json"
	"errors"
	"log"
	"net"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-sql-driver/mysql"

	"github.com/maket12/issues-tracker/backend/internal/domain"
	"github.com/maket12/issues-tracker/backend/internal/service"
)

const maxBodyBytes = 2 << 20

type IssueUseCases interface {
	CreateIssueWithAttributes(ctx context.Context, attr service.AttributeData, author *domain.User) (*domain.Issue, error)
	FillAttributes(ctx context.Context, issueID string, attr service.AttributeData, user *domain.User) (*domain.Issue, error)
	ViewIssue(ctx context.Context, issueID string, user *domain.User) (*domain.Issue, error)
	EditIssue(ctx context.Context, issueID string, changes service.AttributeData, expectedVersion string, user *domain.User) (*domain.Issue, error)
	DeleteIssue(ctx context.Context, issueID string, user *domain.User) (bool, error)
	ChangeIssueStatus(ctx context.Context, issueID, targetStatusID string, user *domain.User, expectedVersion ...string) (*domain.Issue, error)
}

type userKey struct{}

func WithUser(ctx context.Context, u *domain.User) context.Context {
	return context.WithValue(ctx, userKey{}, u)
}

func UserFrom(ctx context.Context) *domain.User {
	u, _ := ctx.Value(userKey{}).(*domain.User)
	return u
}

// RouterOption adds optional parts to the API.
type RouterOption func(*routerConfig)

type routerConfig struct {
  catalog      Catalog
	graph        GraphReader
	sprintReader SprintReader
	auth         AuthUseCases
	roles        RoleUseCases
	lifecycle    LifecycleUseCases
	sprints      SprintUseCases
	board        BoardUseCases
	meta         MetaReader
}

// WithLifecycle adds the endpoints that configure the status graph (LC-1 .. LC-3).
func WithLifecycle(uc LifecycleUseCases) RouterOption {
	return func(c *routerConfig) { c.lifecycle = uc }
}

func WithAuth(uc AuthUseCases) RouterOption      { return func(c *routerConfig) { c.auth = uc } }
func WithRoles(uc RoleUseCases) RouterOption     { return func(c *routerConfig) { c.roles = uc } }
func WithSprints(uc SprintUseCases) RouterOption { return func(c *routerConfig) { c.sprints = uc } }
func WithBoard(uc BoardUseCases) RouterOption    { return func(c *routerConfig) { c.board = uc } }
func WithMeta(r MetaReader) RouterOption         { return func(c *routerConfig) { c.meta = r } }

func NewRouter(issues IssueUseCases, authenticate func(http.Handler) http.Handler, opts ...RouterOption) http.Handler {
	var cfg routerConfig
	for _, opt := range opts {
		opt(&cfg)
	}

	r := chi.NewRouter()
	r.Use(middleware.Recoverer)
	r.Route("/api", func(r chi.Router) {
		if cfg.auth != nil {
			r.Post("/auth/register", register(cfg.auth)) // MA-1
			r.Post("/auth/login", login(cfg.auth))       // MA-2
		}

		r.Group(func(r chi.Router) {
			r.Use(authenticate, requireUser)
			if cfg.catalog != nil {
				catalogRoutes(r, cfg)
			}

			if cfg.auth != nil {
				r.Get("/auth/me", func(w http.ResponseWriter, r *http.Request) {
					writeJSON(w, http.StatusOK, toUserDTO(UserFrom(r.Context())))
				})
				r.Post("/auth/logout", logout(cfg.auth)) // MA-2
			}
			if cfg.roles != nil {
				r.Put("/users/{id}/role", assignRole(cfg.roles)) // MA-3
			}
			if cfg.meta != nil {
				r.Get("/meta", getMeta(cfg.meta))
			}

			r.Post("/issues", createIssue(issues))
			r.Get("/issues/{id}", viewIssue(issues))
			r.Put("/issues/{id}", fillAttributes(issues))
			r.Patch("/issues/{id}", editIssue(issues))
			r.Delete("/issues/{id}", deleteIssue(issues))            // IM-5
			r.Post("/issues/{id}/status", changeIssueStatus(issues)) // LC-4

			if cfg.lifecycle != nil {
				r.Post("/statuses", defineStatus(cfg.lifecycle))                         // LC-1
				r.Post("/transitions", defineTransition(cfg.lifecycle))                  // LC-2
				r.Put("/transitions/{fromId}/{toId}", setTransitionRules(cfg.lifecycle)) // LC-3
			}

			if cfg.sprints != nil {
				r.Post("/sprints", createSprint(cfg.sprints))                  // WO-1
				r.Post("/sprints/{id}/issues", linkIssueToSprint(cfg.sprints)) // WO-2
			}

			if cfg.board != nil {
				r.Get("/board", viewBoard(cfg.board))          // WO-3
				r.Get("/board/filter", filterBoard(cfg.board)) // WO-4
				r.Get("/board/sort", sortBoard(cfg.board))     // WO-5
			}
		})
	})
	return r
}

type attributesRequest struct {
	Name        string       `json:"name"`
	TypeID      string       `json:"typeId"`
	Description *string      `json:"description"`
	AssigneeID  *string      `json:"assigneeId"`
	PriorityID  string       `json:"priorityId"`
	StartDate   *domain.Date `json:"startDate"`
	DueDate     *domain.Date `json:"dueDate"`
}

func (r attributesRequest) attributes() service.AttributeData {
	return service.AttributeData(r)
}

type editIssueRequest struct {
	attributesRequest
	Version string `json:"version"`
}

type refDTO = domain.Reference

type issueDTO struct {
	ID          string       `json:"id"`
	Name        string       `json:"name"`
	Description *string      `json:"description"`
	Type        refDTO       `json:"type"`
	Author      refDTO       `json:"author"`
	Assignee    *refDTO      `json:"assignee"`
	Status      refDTO       `json:"status"`
	Priority    refDTO       `json:"priority"`
	StartDate   domain.Date  `json:"startDate"`
	DueDate     *domain.Date `json:"dueDate"`
	Version     string       `json:"version"`
}

func toDTO(i *domain.Issue) issueDTO {
	d := issueDTO{
		ID: i.ID, Name: i.Name, Description: i.Description,
		Type:      refDTO{ID: i.Type.ID, Name: i.Type.Name},
		Author:    refDTO{ID: i.Author.ID, Name: i.Author.Name},
		Status:    refDTO{ID: i.Status.ID, Name: i.Status.Name},
		Priority:  refDTO{ID: i.Priority.ID, Name: i.Priority.Name},
		StartDate: i.StartDate, DueDate: i.DueDate, Version: i.Version,
	}
	if i.Assignee != nil {
		d.Assignee = &refDTO{ID: i.Assignee.ID, Name: i.Assignee.Name}
	}
	return d
}

func createIssue(uc IssueUseCases) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		user := UserFrom(r.Context())
		if user == nil {
			writeError(w, domain.ErrUnauthorized)
			return
		}
		var req attributesRequest
		if !decodeBody(w, r, &req) {
			return
		}
		issue, err := uc.CreateIssueWithAttributes(r.Context(), req.attributes(), user)
		if err != nil {
			writeError(w, err)
			return
		}
		w.Header().Set("Location", "/api/issues/"+issue.ID)
		writeJSON(w, http.StatusCreated, toDTO(issue))
	}
}

func fillAttributes(uc IssueUseCases) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		user := UserFrom(r.Context())
		if user == nil {
			writeError(w, domain.ErrUnauthorized)
			return
		}
		var req editIssueRequest
		if !decodeBody(w, r, &req) {
			return
		}
		var issue *domain.Issue
		var err error
		if req.Version != "" {
			issue, err = uc.EditIssue(r.Context(), chi.URLParam(r, "id"), req.attributes(), req.Version, user)
		} else {
			issue, err = uc.FillAttributes(r.Context(), chi.URLParam(r, "id"), req.attributes(), user)
		}
		if err != nil {
			writeError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, toDTO(issue))
	}
}

func viewIssue(uc IssueUseCases) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		user := UserFrom(r.Context())
		if user == nil {
			writeError(w, domain.ErrUnauthorized)
			return
		}
		issue, err := uc.ViewIssue(r.Context(), chi.URLParam(r, "id"), user)
		if err != nil {
			writeError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, toDTO(issue))
	}
}

func editIssue(uc IssueUseCases) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		user := UserFrom(r.Context())
		if user == nil {
			writeError(w, domain.ErrUnauthorized)
			return
		}
		var req editIssueRequest
		if !decodeBody(w, r, &req) {
			return
		}
		issue, err := uc.EditIssue(r.Context(), chi.URLParam(r, "id"), req.attributes(), req.Version, user)
		if err != nil {
			writeError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, toDTO(issue))
	}
}

type changeStatusRequest struct {
	StatusID string  `json:"statusId"`
	Version  *string `json:"version"`
}

// changeIssueStatus handles POST /api/issues/{id}/status (LC-4, LC-5).
//
//	401 no authenticated user    403 the transition exists but the user's rule does not allow them
//	404 unknown issue            409 no such transition, or the issue was changed meanwhile
//	422 missing or unknown statusId    200 updated, body = the saved issue
func changeIssueStatus(uc IssueUseCases) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		user := UserFrom(r.Context())
		if user == nil {
			writeError(w, domain.ErrUnauthorized)
			return
		}
		var req changeStatusRequest
		if !decodeBody(w, r, &req) {
			return
		}
		var version []string
		if req.Version != nil {
			version = []string{*req.Version}
		}
		issue, err := uc.ChangeIssueStatus(r.Context(), chi.URLParam(r, "id"), req.StatusID, user, version...)
		if err != nil {
			writeError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, toDTO(issue))
	}
}

func deleteIssue(uc IssueUseCases) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		user := UserFrom(r.Context())
		if user == nil {
			writeError(w, domain.ErrUnauthorized)
			return
		}
		deleted, err := uc.DeleteIssue(r.Context(), chi.URLParam(r, "id"), user)
		if err != nil {
			writeError(w, err)
			return
		}
		writeJSON(w, http.StatusOK, map[string]bool{"deleted": deleted})
	}
}

func decodeBody(w http.ResponseWriter, r *http.Request, dst any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, maxBodyBytes)
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(dst); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request body: " + err.Error()})
		return false
	}
	return true
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, err error) {
	var ve *domain.ValidationError
	switch {
	case errors.As(err, &ve):
		writeJSON(w, http.StatusUnprocessableEntity, map[string]any{"error": "validation failed", "fields": ve.Fields})
	case errors.Is(err, domain.ErrUnauthorized), errors.Is(err, domain.ErrInvalidCredentials):
		writeJSON(w, http.StatusUnauthorized, map[string]string{"error": err.Error()})
	case errors.Is(err, domain.ErrForbidden):
		writeJSON(w, http.StatusForbidden, map[string]string{"error": "access denied"})
	case errors.Is(err, domain.ErrNotFound):
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "not found"})
	case errors.Is(err, domain.ErrConflict),
		errors.Is(err, domain.ErrStatusExists),
		errors.Is(err, domain.ErrTransitionExists),
		errors.Is(err, domain.ErrTransitionNotAllowed),
		errors.Is(err, domain.ErrEmailTaken),
		errors.Is(err, domain.ErrSprintClosed),
		errors.Is(err, domain.ErrIssueAlreadyInSprint):
		writeJSON(w, http.StatusConflict, map[string]string{"error": err.Error()})
	case errors.Is(err, domain.ErrNoInitialStatus),
		errors.Is(err, domain.ErrNoDefaultRole),
		errors.Is(err, domain.ErrUnsafeDefaultRole):
		log.Printf("misconfiguration: %v", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
	case isDBUnavailable(err):
		log.Printf("database unavailable: %v", err)
		w.Header().Set("Retry-After", "5")
		writeJSON(w, http.StatusServiceUnavailable,
			map[string]string{"error": "database is temporarily unavailable, please retry shortly"})
	default:
		log.Printf("internal error: %v", err)
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "internal error"})
	}
}

func isDBUnavailable(err error) bool {
	var ne net.Error
	var serverError *mysql.MySQLError
	return (errors.As(err, &serverError) && serverError.Number == 1053) || // ER_SERVER_SHUTDOWN
		errors.Is(err, driver.ErrBadConn) ||
		errors.Is(err, mysql.ErrInvalidConn) ||
		errors.Is(err, context.DeadlineExceeded) ||
		errors.As(err, &ne)
}

package httpapi

import (
	"context"
	"net/http"

	"github.com/maket12/issues-tracker/backend/internal/domain"
)

type MetaReader interface {
	ListIssueTypes(ctx context.Context) ([]domain.IssueType, error)
	ListPriorities(ctx context.Context) ([]domain.Priority, error)
	ListStatuses(ctx context.Context) ([]domain.Status, error)
	ListUsers(ctx context.Context) ([]domain.User, error)
}

type metaDTO struct {
	CurrentUser userDTO  `json:"currentUser"`
	Types       []refDTO `json:"types"`
	Priorities  []refDTO `json:"priorities"`
	Statuses    []refDTO `json:"statuses"`
	Users       []refDTO `json:"users"`
}

func getMeta(reader MetaReader) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		user := UserFrom(r.Context())
		if user == nil {
			writeError(w, domain.ErrUnauthorized)
			return
		}
		types, err := reader.ListIssueTypes(r.Context())
		if err != nil {
			writeError(w, err)
			return
		}
		priorities, err := reader.ListPriorities(r.Context())
		if err != nil {
			writeError(w, err)
			return
		}
		statuses, err := reader.ListStatuses(r.Context())
		if err != nil {
			writeError(w, err)
			return
		}
		users, err := reader.ListUsers(r.Context())
		if err != nil {
			writeError(w, err)
			return
		}

		dto := metaDTO{
			CurrentUser: toUserDTO(user),
			Types:       make([]refDTO, 0, len(types)),
			Priorities:  make([]refDTO, 0, len(priorities)),
			Statuses:    make([]refDTO, 0, len(statuses)),
			Users:       make([]refDTO, 0, len(users)),
		}
		for _, t := range types {
			dto.Types = append(dto.Types, refDTO{ID: t.ID, Name: t.Name})
		}
		for _, p := range priorities {
			dto.Priorities = append(dto.Priorities, refDTO{ID: p.ID, Name: p.Name})
		}
		for _, s := range statuses {
			dto.Statuses = append(dto.Statuses, refDTO{ID: s.ID, Name: s.Name})
		}
		for _, u := range users {
			dto.Users = append(dto.Users, refDTO{ID: u.ID, Name: u.Name})
		}
		writeJSON(w, http.StatusOK, dto)
	}
}

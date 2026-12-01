package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	_ "github.com/go-sql-driver/mysql"
	"github.com/jmoiron/sqlx"

	"github.com/maket12/issues-tracker/backend/internal/httpapi"
	"github.com/maket12/issues-tracker/backend/internal/repository"
	"github.com/maket12/issues-tracker/backend/internal/service"
)

func main() {
	db, err := sqlx.Open("mysql", mysqlDSN())
	if err != nil {
		log.Fatalf("open mysql: %v", err)
	}
	defer db.Close()

	db.SetMaxOpenConns(25)
	db.SetMaxIdleConns(10)
	db.SetConnMaxLifetime(5 * time.Minute)

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	if err := db.PingContext(ctx); err != nil {
		log.Fatalf("ping mysql: %v", err)
	}

	// Repositories
	userRepo := repository.NewUserRepo(db)
	roleRepo := repository.NewRoleRepo(db)
	sessionRepo := repository.NewSessionRepo()
	issueRepo := repository.NewIssueRepo(db)
	sprintRepo := repository.NewSprintRepo(db)
	lifecycleRepo := repository.NewLifecycleRepo(db)
	statusRepo := repository.NewStatusRepo(db)
	boardRepo := repository.NewBoardRepo()
	metaRepo := repository.NewMetaRepo(db)

	// Services
	authSvc := service.NewAuthService(userRepo, roleRepo, service.BcryptHasher{}, sessionRepo)
	roleSvc := service.NewRoleService(roleRepo, userRepo)
	issueSvc := service.NewIssueService(issueRepo, sprintRepo, lifecycleRepo)
	lifecycleSvc := service.NewLifecycleService(lifecycleRepo, statusRepo, roleRepo)
	sprintSvc := service.NewSprintService(sprintRepo, issueRepo)
	boardSvc := service.NewBoardService(boardRepo, issueRepo, sprintRepo)

	router := httpapi.NewRouter(
		issueSvc,
		httpapi.SessionAuthenticator(sessionRepo, userRepo),
		httpapi.WithAuth(authSvc),
		httpapi.WithRoles(roleSvc),
		httpapi.WithLifecycle(lifecycleSvc),
		httpapi.WithSprints(sprintSvc),
		httpapi.WithBoard(boardSvc),
		httpapi.WithMeta(metaRepo),
	)

	addr := envOr("HTTP_ADDR", ":8080")
	srv := &http.Server{
		Addr:              addr,
		Handler:           router,
		ReadHeaderTimeout: 5 * time.Second,
	}

	go func() {
		log.Printf("IssueTrack backend listening on %s", addr)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("listen: %v", err)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	<-stop

	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer shutdownCancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Printf("graceful shutdown error: %v", err)
	}
}

func mysqlDSN() string {
	if full := os.Getenv("MYSQL_DSN"); full != "" {
		return full
	}
	user := envOr("APP_USER", "issuetrack")
	pass := envOr("APP_PASSWORD", "issuetrack")
	host := envOr("DB_HOST", "127.0.0.1")
	port := envOr("DB_PORT", "3306")
	name := envOr("MYSQL_DATABASE", "issuetrack")
	return fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?parseTime=true&loc=UTC&charset=utf8mb4", user, pass, host, port, name)
}

func envOr(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

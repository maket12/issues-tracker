package repository

import (
	"context"

	"github.com/jmoiron/sqlx"

	"github.com/maket12/issues-tracker/backend/internal/domain"
)

type MetaRepo struct {
	db *sqlx.DB
}

func NewMetaRepo(db *sqlx.DB) *MetaRepo {
	return &MetaRepo{db: db}
}

func (r *MetaRepo) ListIssueTypes(ctx context.Context) ([]domain.IssueType, error) {
	var rows []struct {
		ID   string `db:"id"`
		Name string `db:"name"`
	}
	if err := r.db.SelectContext(ctx, &rows, "SELECT id, name FROM IssueTypes ORDER BY `key`"); err != nil {
		return nil, err
	}
	out := make([]domain.IssueType, 0, len(rows))
	for _, row := range rows {
		out = append(out, domain.IssueType{ID: row.ID, Name: row.Name})
	}
	return out, nil
}

func (r *MetaRepo) ListPriorities(ctx context.Context) ([]domain.Priority, error) {
	var rows []struct {
		ID   string `db:"id"`
		Name string `db:"name"`
	}
	if err := r.db.SelectContext(ctx, &rows, "SELECT id, name FROM Priorities ORDER BY `key`"); err != nil {
		return nil, err
	}
	out := make([]domain.Priority, 0, len(rows))
	for _, row := range rows {
		out = append(out, domain.Priority{ID: row.ID, Name: row.Name})
	}
	return out, nil
}

func (r *MetaRepo) ListStatuses(ctx context.Context) ([]domain.Status, error) {
	var rows []struct {
		ID   string `db:"id"`
		Name string `db:"name"`
	}
	if err := r.db.SelectContext(ctx, &rows, "SELECT id, name FROM Statuses ORDER BY `key`"); err != nil {
		return nil, err
	}
	out := make([]domain.Status, 0, len(rows))
	for _, row := range rows {
		out = append(out, domain.Status{ID: row.ID, Name: row.Name})
	}
	return out, nil
}

func (r *MetaRepo) ListUsers(ctx context.Context) ([]domain.User, error) {
	var rows []struct {
		ID   string `db:"id"`
		Name string `db:"name"`
	}
	if err := r.db.SelectContext(ctx, &rows, "SELECT id, name FROM Users ORDER BY `key`"); err != nil {
		return nil, err
	}
	out := make([]domain.User, 0, len(rows))
	for _, row := range rows {
		out = append(out, domain.User{ID: row.ID, Name: row.Name})
	}
	return out, nil
}

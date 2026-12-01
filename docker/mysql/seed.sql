INSERT IGNORE INTO Roles (id, name) VALUES
  ('user', 'User'),
  ('admin', 'Authorized User'),
  ('qa', 'QA Role');

INSERT IGNORE INTO RolesPermissions (role, permission)
SELECT `key`, perm FROM Roles
JOIN (
  SELECT 'CREATE_ISSUE' AS perm UNION ALL
  SELECT 'VIEW_ISSUE' UNION ALL
  SELECT 'EDIT_ISSUE'
) p ON Roles.id = 'user';

INSERT IGNORE INTO RolesPermissions (role, permission)
SELECT `key`, perm FROM Roles
JOIN (
  SELECT 'CREATE_ISSUE' AS perm UNION ALL
  SELECT 'VIEW_ISSUE' UNION ALL
  SELECT 'EDIT_ISSUE' UNION ALL
  SELECT 'DELETE_ISSUE' UNION ALL
  SELECT 'MANAGE_ROLES' UNION ALL
  SELECT 'CONFIGURE_LIFECYCLE' UNION ALL
  SELECT 'MANAGE_SPRINTS'
) p ON Roles.id = 'admin';

INSERT IGNORE INTO IssueTypes (id, name) VALUES
  ('feature', 'Feature'),
  ('bug', 'Bug'),
  ('task', 'Task');

INSERT IGNORE INTO Priorities (id, name) VALUES
  ('low', 'Low'),
  ('medium', 'Medium'),
  ('high', 'High'),
  ('critical', 'Critical');

INSERT IGNORE INTO Statuses (id, name) VALUES
  ('open', 'New'),
  ('in_progress', 'In Progress'),
  ('code_review', 'Code Review'),
  ('done', 'Done');
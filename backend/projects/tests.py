from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Project, Task

User = get_user_model()


class ProjectAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="ali", password="SecurePass123!")
        self.other = User.objects.create_user(username="other", password="SecurePass123!")
        self.client.force_authenticate(user=self.user)
        self.list_url = reverse("project-list")

    def test_create_project(self):
        res = self.client.post(
            self.list_url,
            {"name": "TaskFlow", "description": "Portfolio app"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data["name"], "TaskFlow")
        self.assertEqual(res.data["owner"], self.user.id)
        self.assertEqual(Project.objects.count(), 1)

    def test_create_project_blank_name(self):
        res = self.client.post(self.list_url, {"name": "  "}, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(res.data["error"]["code"], "validation_error")

    def test_create_duplicate_project_name(self):
        Project.objects.create(name="TaskFlow", owner=self.user)
        res = self.client.post(self.list_url, {"name": "taskflow"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("name", res.data["error"]["details"])

    def test_list_only_own_projects(self):
        Project.objects.create(name="Mine", owner=self.user)
        Project.objects.create(name="Theirs", owner=self.other)
        res = self.client.get(self.list_url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        names = [p["name"] for p in res.data["results"]]
        self.assertEqual(names, ["Mine"])

    def test_cannot_access_others_project(self):
        project = Project.objects.create(name="Secret", owner=self.other)
        url = reverse("project-detail", args=[project.id])
        res = self.client.get(url)
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)

    def test_update_project(self):
        project = Project.objects.create(name="Old", owner=self.user)
        url = reverse("project-detail", args=[project.id])
        res = self.client.patch(url, {"name": "New"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        project.refresh_from_db()
        self.assertEqual(project.name, "New")

    def test_delete_project(self):
        project = Project.objects.create(name="Gone", owner=self.user)
        url = reverse("project-detail", args=[project.id])
        res = self.client.delete(url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertFalse(Project.objects.filter(id=project.id).exists())

    def test_project_stats(self):
        project = Project.objects.create(name="Stats", owner=self.user)
        Task.objects.create(title="A", project=project, status=Task.Status.TODO)
        Task.objects.create(title="B", project=project, status=Task.Status.DONE)
        Task.objects.create(title="C", project=project, status=Task.Status.DONE)
        url = reverse("project-stats", args=[project.id])
        res = self.client.get(url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["total"], 3)
        self.assertEqual(res.data["by_status"]["todo"], 1)
        self.assertEqual(res.data["by_status"]["done"], 2)


class TaskAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="ali", password="SecurePass123!")
        self.other = User.objects.create_user(username="other", password="SecurePass123!")
        self.client.force_authenticate(user=self.user)
        self.project = Project.objects.create(name="Main", owner=self.user)
        self.other_project = Project.objects.create(name="Other", owner=self.other)
        self.list_url = reverse("task-list")

    def test_create_task(self):
        res = self.client.post(
            self.list_url,
            {
                "title": "Write tests",
                "project": self.project.id,
                "status": "todo",
                "priority": "high",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data["title"], "Write tests")
        self.assertEqual(res.data["priority"], "high")

    def test_create_task_on_others_project_forbidden(self):
        res = self.client.post(
            self.list_url,
            {"title": "Hack", "project": self.other_project.id},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_filter_by_status(self):
        Task.objects.create(title="A", project=self.project, status=Task.Status.TODO)
        Task.objects.create(title="B", project=self.project, status=Task.Status.DONE)
        res = self.client.get(self.list_url, {"status": "done", "project": self.project.id})
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data["results"]), 1)
        self.assertEqual(res.data["results"][0]["title"], "B")

    def test_invalid_status_filter(self):
        res = self.client.get(self.list_url, {"status": "invalid"})
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_update_task_status(self):
        task = Task.objects.create(title="Move", project=self.project)
        url = reverse("task-detail", args=[task.id])
        res = self.client.patch(url, {"status": "in_progress"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        task.refresh_from_db()
        self.assertEqual(task.status, "in_progress")

    def test_cannot_access_others_task(self):
        task = Task.objects.create(title="Secret", project=self.other_project)
        url = reverse("task-detail", args=[task.id])
        res = self.client.get(url)
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)

    def test_delete_task(self):
        task = Task.objects.create(title="Remove me", project=self.project)
        url = reverse("task-detail", args=[task.id])
        res = self.client.delete(url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertFalse(Task.objects.filter(id=task.id).exists())

    def test_unauthenticated_access(self):
        self.client.force_authenticate(user=None)
        res = self.client.get(self.list_url)
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

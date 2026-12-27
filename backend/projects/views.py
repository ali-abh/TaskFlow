from django.db.models import Count, Prefetch
from rest_framework import viewsets, permissions, filters, status
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .models import Project, Task
from .serializers import ProjectSerializer, ProjectListSerializer, TaskSerializer
from .permissions import IsProjectOwner


class ProjectViewSet(viewsets.ModelViewSet):
    """
    CRUD for projects owned by the authenticated user.

    list:    GET  /api/projects/
    create:  POST /api/projects/
    retrieve GET  /api/projects/{id}/
    update:  PUT/PATCH /api/projects/{id}/
    destroy: DELETE /api/projects/{id}/
    stats:   GET  /api/projects/{id}/stats/
    """

    permission_classes = [permissions.IsAuthenticated, IsProjectOwner]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "description"]
    ordering_fields = ["name", "created_at", "updated_at"]
    ordering = ["-updated_at"]

    def get_queryset(self):
        return (
            Project.objects.filter(owner=self.request.user)
            .annotate(_task_count=Count("tasks"))
            .prefetch_related(
                Prefetch("tasks", queryset=Task.objects.select_related("assignee"))
            )
        )

    def get_serializer_class(self):
        if self.action == "list":
            return ProjectListSerializer
        return ProjectSerializer

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        name = instance.name
        self.perform_destroy(instance)
        return Response(
            {"success": True, "message": f"Project '{name}' deleted."},
            status=status.HTTP_200_OK,
        )

    @action(detail=True, methods=["get"])
    def stats(self, request, pk=None):
        """Return task counts grouped by status for a project."""
        project = self.get_object()
        qs = project.tasks.values("status").annotate(count=Count("id"))
        by_status = {row["status"]: row["count"] for row in qs}
        return Response(
            {
                "success": True,
                "project_id": project.id,
                "total": sum(by_status.values()),
                "by_status": {
                    "todo": by_status.get(Task.Status.TODO, 0),
                    "in_progress": by_status.get(Task.Status.IN_PROGRESS, 0),
                    "done": by_status.get(Task.Status.DONE, 0),
                },
            }
        )


class TaskViewSet(viewsets.ModelViewSet):
    """
    CRUD for tasks belonging to the user's projects.

    Supports query params:
      ?project=<id>   filter by project
      ?status=todo|in_progress|done
      ?priority=low|medium|high
      ?search=<text>
    """

    serializer_class = TaskSerializer
    permission_classes = [permissions.IsAuthenticated, IsProjectOwner]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["title", "description"]
    ordering_fields = ["priority", "status", "due_date", "created_at", "updated_at"]
    ordering = ["-updated_at"]

    def get_queryset(self):
        qs = Task.objects.filter(project__owner=self.request.user).select_related(
            "project", "assignee"
        )

        project_id = self.request.query_params.get("project")
        status_param = self.request.query_params.get("status")
        priority = self.request.query_params.get("priority")

        if project_id:
            try:
                qs = qs.filter(project_id=int(project_id))
            except (TypeError, ValueError):
                raise ValidationError({"project": "Must be a valid integer id."})

        if status_param:
            valid = {c.value for c in Task.Status}
            if status_param not in valid:
                raise ValidationError(
                    {"status": f"Invalid status. Choose from: {', '.join(sorted(valid))}."}
                )
            qs = qs.filter(status=status_param)

        if priority:
            valid = {c.value for c in Task.Priority}
            if priority not in valid:
                raise ValidationError(
                    {"priority": f"Invalid priority. Choose from: {', '.join(sorted(valid))}."}
                )
            qs = qs.filter(priority=priority)

        return qs

    def perform_create(self, serializer):
        project = serializer.validated_data["project"]
        if project.owner_id != self.request.user.id:
            raise PermissionDenied("You can only add tasks to your own projects.")
        serializer.save()

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        title = instance.title
        self.perform_destroy(instance)
        return Response(
            {"success": True, "message": f"Task '{title}' deleted."},
            status=status.HTTP_200_OK,
        )

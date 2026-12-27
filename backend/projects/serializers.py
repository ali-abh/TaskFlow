from django.contrib.auth import get_user_model
from rest_framework import serializers
from .models import Project, Task

User = get_user_model()


class UserBriefSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "username", "first_name", "last_name")


class TaskSerializer(serializers.ModelSerializer):
    assignee_detail = UserBriefSerializer(source="assignee", read_only=True)

    class Meta:
        model = Task
        fields = (
            "id",
            "title",
            "description",
            "project",
            "status",
            "priority",
            "assignee",
            "assignee_detail",
            "due_date",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("created_at", "updated_at")

    def validate_title(self, value: str) -> str:
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Title cannot be blank.")
        if len(value) < 2:
            raise serializers.ValidationError("Title must be at least 2 characters.")
        return value

    def validate_status(self, value: str) -> str:
        valid = {c.value for c in Task.Status}
        if value not in valid:
            raise serializers.ValidationError(
                f"Invalid status. Choose from: {', '.join(sorted(valid))}."
            )
        return value

    def validate_priority(self, value: str) -> str:
        valid = {c.value for c in Task.Priority}
        if value not in valid:
            raise serializers.ValidationError(
                f"Invalid priority. Choose from: {', '.join(sorted(valid))}."
            )
        return value

    def validate(self, attrs):
        """Cross-field / ownership checks."""
        project = attrs.get("project") or getattr(self.instance, "project", None)
        request = self.context.get("request")

        if project and request and project.owner_id != request.user.id:
            raise serializers.ValidationError(
                {"project": "You can only manage tasks in your own projects."}
            )

        due = attrs.get("due_date")
        if due is not None and self.instance is None:
            # Only warn on create if due date is in the far past (optional soft rule)
            pass

        return attrs


class ProjectSerializer(serializers.ModelSerializer):
    owner_detail = UserBriefSerializer(source="owner", read_only=True)
    task_count = serializers.SerializerMethodField()
    tasks = TaskSerializer(many=True, read_only=True)

    class Meta:
        model = Project
        fields = (
            "id",
            "name",
            "description",
            "owner",
            "owner_detail",
            "task_count",
            "tasks",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("owner", "created_at", "updated_at")

    def get_task_count(self, obj) -> int:
        # Prefer annotated value when available
        if hasattr(obj, "_task_count"):
            return obj._task_count
        return obj.tasks.count()

    def validate_name(self, value: str) -> str:
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Project name cannot be blank.")
        if len(value) < 2:
            raise serializers.ValidationError("Name must be at least 2 characters.")
        return value

    def validate(self, attrs):
        request = self.context.get("request")
        name = attrs.get("name")
        if name and request:
            qs = Project.objects.filter(owner=request.user, name__iexact=name)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError(
                    {"name": "You already have a project with this name."}
                )
        return attrs


class ProjectListSerializer(serializers.ModelSerializer):
    """Lightweight list representation (no nested tasks)."""

    owner_detail = UserBriefSerializer(source="owner", read_only=True)
    task_count = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = (
            "id",
            "name",
            "description",
            "owner",
            "owner_detail",
            "task_count",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("owner", "created_at", "updated_at")

    def get_task_count(self, obj) -> int:
        if hasattr(obj, "_task_count"):
            return obj._task_count
        return obj.tasks.count()

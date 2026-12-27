from rest_framework.permissions import BasePermission, SAFE_METHODS
from .models import Project, Task


class IsProjectOwner(BasePermission):
    """Object-level: only the project owner may access."""

    message = "You do not own this project."

    def has_object_permission(self, request, view, obj):
        if isinstance(obj, Project):
            return obj.owner_id == request.user.id
        if isinstance(obj, Task):
            return obj.project.owner_id == request.user.id
        return False

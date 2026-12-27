from django.contrib.auth import get_user_model
from rest_framework import generics, permissions, status, viewsets, filters
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .serializers import RegisterSerializer, UserSerializer, UserAdminSerializer

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {
                "success": True,
                "message": "Account created successfully.",
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )


class MeView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)


class IsStaffUser(permissions.BasePermission):
    message = "Staff access required."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)


class UserAdminViewSet(viewsets.ModelViewSet):
    """
    Staff-only user management.

    list:    GET    /api/auth/users/
    retrieve GET    /api/auth/users/{id}/
    update:  PATCH  /api/auth/users/{id}/
    destroy: DELETE /api/auth/users/{id}/
    toggle_active: POST /api/auth/users/{id}/toggle_active/
    """

    queryset = User.objects.all().order_by("-date_joined")
    serializer_class = UserAdminSerializer
    permission_classes = [IsStaffUser]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["username", "email", "first_name", "last_name"]
    ordering_fields = ["username", "date_joined", "last_login", "is_active"]
    http_method_names = ["get", "patch", "delete", "post", "head", "options"]

    def get_queryset(self):
        qs = super().get_queryset()
        active = self.request.query_params.get("is_active")
        staff = self.request.query_params.get("is_staff")
        if active is not None:
            qs = qs.filter(is_active=active.lower() in ("1", "true", "yes"))
        if staff is not None:
            qs = qs.filter(is_staff=staff.lower() in ("1", "true", "yes"))
        return qs

    def destroy(self, request, *args, **kwargs):
        user = self.get_object()
        if user.id == request.user.id:
            raise ValidationError({"detail": "You cannot delete your own account."})
        if user.is_superuser and not request.user.is_superuser:
            raise PermissionDenied("Only superusers can delete other superusers.")
        username = user.username
        user.delete()
        return Response(
            {"success": True, "message": f"User '{username}' deleted."},
            status=status.HTTP_200_OK,
        )

    def partial_update(self, request, *args, **kwargs):
        user = self.get_object()
        # Non-superuser staff cannot promote to superuser or edit superusers
        if user.is_superuser and not request.user.is_superuser:
            raise PermissionDenied("Only superusers can edit other superusers.")
        if "is_superuser" in request.data and not request.user.is_superuser:
            raise PermissionDenied("Only superusers can change superuser status.")
        if user.id == request.user.id and request.data.get("is_active") is False:
            raise ValidationError({"is_active": "You cannot deactivate yourself."})
        return super().partial_update(request, *args, **kwargs)

    @action(detail=True, methods=["post"])
    def toggle_active(self, request, pk=None):
        user = self.get_object()
        if user.id == request.user.id:
            raise ValidationError({"detail": "You cannot deactivate yourself."})
        if user.is_superuser and not request.user.is_superuser:
            raise PermissionDenied("Only superusers can modify other superusers.")
        user.is_active = not user.is_active
        user.save(update_fields=["is_active"])
        return Response(
            {
                "success": True,
                "id": user.id,
                "username": user.username,
                "is_active": user.is_active,
            }
        )

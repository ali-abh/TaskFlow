"""
Centralized exception handling for consistent API error responses.

Every error returns the same shape:
{
  "success": false,
  "error": {
    "code": "validation_error",
    "message": "Human-readable summary",
    "details": { "field": ["error1", ...] }   # optional
  }
}
"""
from rest_framework.views import exception_handler
from rest_framework.exceptions import ValidationError, NotAuthenticated, PermissionDenied, NotFound
from rest_framework.response import Response
from rest_framework import status


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)

    if response is None:
        return Response(
            {
                "success": False,
                "error": {
                    "code": "server_error",
                    "message": "An unexpected error occurred.",
                    "details": None,
                },
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    code = "error"
    message = "An error occurred."
    details = None

    if isinstance(exc, ValidationError):
        code = "validation_error"
        message = "Invalid input."
        details = response.data
        # Flatten non-field errors into message when possible
        if isinstance(response.data, dict) and "non_field_errors" in response.data:
            message = response.data["non_field_errors"][0]
    elif isinstance(exc, NotAuthenticated):
        code = "not_authenticated"
        message = "Authentication credentials were not provided or are invalid."
    elif isinstance(exc, PermissionDenied):
        code = "permission_denied"
        message = str(exc.detail) if exc.detail else "You do not have permission to perform this action."
    elif isinstance(exc, NotFound):
        code = "not_found"
        message = str(exc.detail) if exc.detail else "Resource not found."
    else:
        # Generic DRF exception
        if isinstance(response.data, dict):
            detail = response.data.get("detail")
            if detail:
                message = str(detail)
            else:
                details = response.data
        elif isinstance(response.data, list):
            message = str(response.data[0]) if response.data else message

    response.data = {
        "success": False,
        "error": {
            "code": code,
            "message": message,
            "details": details,
        },
    }
    return response

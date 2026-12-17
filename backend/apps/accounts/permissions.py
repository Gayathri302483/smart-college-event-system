from rest_framework.permissions import BasePermission


class IsAdminRole(BasePermission):
    """Allows access only to authenticated users with ADMIN role or Django superuser."""

    message = 'Administrator privileges are required for this action.'

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (user.role == 'ADMIN' or user.is_superuser)
        )


class IsVerifiedStudent(BasePermission):
    """Allows access only to verified Student accounts."""

    message = 'A verified student account is required for this action.'

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.role == 'STUDENT'
            and user.is_verified
        )


class IsAuthenticatedVerifiedUser(BasePermission):
    """Allows access to admins or verified students."""

    message = 'Your account must be verified before accessing this resource.'

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated):
            return False
        if user.role == 'ADMIN' or user.is_superuser:
            return True
        return user.is_verified

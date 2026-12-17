from django.db.models import Count, ProtectedError, Q
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from apps.accounts.permissions import IsAdminRole
from .models import Category, Event
from .serializers import CategorySerializer, EventSerializer


class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    pagination_class = None

    def get_queryset(self):
        return Category.objects.annotate(
            events_count=Count('events', filter=Q(events__is_active=True))
        ).order_by('name')

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [AllowAny()]
        return [IsAdminRole()]

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        try:
            instance.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except ProtectedError:
            return Response(
                {'detail': 'Cannot delete category while events are assigned to it.'},
                status=status.HTTP_400_BAD_REQUEST,
            )


class EventViewSet(viewsets.ModelViewSet):
    serializer_class = EventSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [AllowAny()]
        return [IsAdminRole()]

    def get_queryset(self):
        queryset = Event.objects.select_related('category', 'created_by').all()

        # Non-admin users see active events only unless explicitly requested by admin
        user = self.request.user
        is_admin = bool(user and user.is_authenticated and (user.role == 'ADMIN' or user.is_superuser))
        include_inactive = self.request.query_params.get('include_inactive', 'false').lower() == 'true'
        if not (is_admin and include_inactive):
            queryset = queryset.filter(is_active=True)

        search = self.request.query_params.get('search', '').strip()
        category = self.request.query_params.get('category', '').strip()
        upcoming = self.request.query_params.get('upcoming', '').strip().lower()

        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(venue__icontains=search)
                | Q(category__name__icontains=search)
            )
        if category and category.lower() != 'all':
            if category.isdigit():
                queryset = queryset.filter(category_id=int(category))
            else:
                queryset = queryset.filter(Q(category__name__iexact=category) | Q(category__slug__iexact=category))

        if upcoming in ('true', '1'):
            queryset = queryset.filter(event_date__gte=timezone.now())

        return queryset.order_by('event_date')

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

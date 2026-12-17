from django.db import transaction
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import serializers
from .models import Category, DEFAULT_EVENT_POSTER, Event


class CategorySerializer(serializers.ModelSerializer):
    events_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'description', 'badge_color', 'events_count', 'created_at']
        read_only_fields = ['id', 'slug', 'created_at', 'events_count']


class EventSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    category_slug = serializers.CharField(source='category.slug', read_only=True)
    category_badge = serializers.CharField(source='category.badge_color', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    display_poster = serializers.SerializerMethodField()
    is_registration_open = serializers.BooleanField(read_only=True)
    registered_count = serializers.SerializerMethodField()
    my_registration = serializers.SerializerMethodField()

    class Meta:
        model = Event
        fields = [
            'id',
            'title',
            'description',
            'category',
            'category_name',
            'category_slug',
            'category_badge',
            'event_date',
            'registration_deadline',
            'venue',
            'seat_limit',
            'available_seats',
            'poster_image',
            'poster_url',
            'display_poster',
            'is_active',
            'is_registration_open',
            'registered_count',
            'my_registration',
            'created_by',
            'created_by_name',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'available_seats', 'created_by', 'created_at', 'updated_at']

    def get_created_by_name(self, obj):
        return obj.created_by.full_name if obj.created_by else 'Event Coordinator'

    def get_display_poster(self, obj):
        request = self.context.get('request')
        if obj.poster_image:
            url = obj.poster_image.url
            return request.build_absolute_uri(url) if request else url
        if obj.poster_url:
            return obj.poster_url
        return DEFAULT_EVENT_POSTER

    def get_registered_count(self, obj):
        return max(0, obj.seat_limit - obj.available_seats)

    def get_my_registration(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated or request.user.role != 'STUDENT':
            return None
        reg = obj.registrations.filter(student=request.user).exclude(status='CANCELLED').first()
        if not reg:
            return None
        return {
            'id': reg.id,
            'status': reg.status,
            'attendance': reg.attendance,
            'qr_code_token': reg.qr_code_token,
        }

    def validate_seat_limit(self, value):
        if value < 1 or value > 5000:
            raise serializers.ValidationError('Seat limit must be between 1 and 5000.')
        return value

    def validate(self, attrs):
        if 'is_active' not in self.initial_data:
            if self.instance is None:
                attrs['is_active'] = True
            else:
                attrs.pop('is_active', None)
        event_date = attrs.get('event_date', getattr(self.instance, 'event_date', None))
        deadline = attrs.get('registration_deadline', getattr(self.instance, 'registration_deadline', None))
        if deadline and event_date and deadline > event_date:
            raise serializers.ValidationError(
                {'registration_deadline': 'Registration deadline must be on or before the event date.'}
            )
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        seat_limit = validated_data.get('seat_limit', 100)
        validated_data['available_seats'] = seat_limit
        return super().create(validated_data)

    @transaction.atomic
    def update(self, instance, validated_data):
        old_limit = instance.seat_limit
        new_limit = validated_data.get('seat_limit', old_limit)
        seat_diff = new_limit - old_limit
        new_available = max(0, min(new_limit, instance.available_seats + seat_diff))
        instance = super().update(instance, validated_data)
        if instance.available_seats != new_available:
            instance.available_seats = new_available
            instance.save(update_fields=['available_seats'])
        return instance

from django.contrib import admin
from .models import Category, Event


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'badge_color', 'created_at')


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ('title', 'category', 'event_date', 'venue', 'available_seats', 'seat_limit', 'is_active')
    list_filter = ('category', 'is_active')
    search_fields = ('title', 'venue')

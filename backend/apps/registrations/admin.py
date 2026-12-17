from django.contrib import admin
from .models import Registration


@admin.register(Registration)
class RegistrationAdmin(admin.ModelAdmin):
    list_display = ('student', 'event', 'status', 'attendance', 'qr_code_token', 'registered_at')
    list_filter = ('status', 'attendance', 'event')
    search_fields = ('student__full_name', 'student__email', 'qr_code_token')

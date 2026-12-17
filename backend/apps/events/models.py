from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone
from django.utils.text import slugify


DEFAULT_EVENT_POSTER = (
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=60'
)


class Category(models.Model):
    """Event category such as Technical, Cultural, Workshop, Seminar, Hackathon."""

    BADGE_CHOICES = [
        ('primary', 'Navy / Primary'),
        ('danger', 'Red / Danger'),
        ('success', 'Green / Success'),
        ('info', 'Cyan / Info'),
        ('warning', 'Gold / Warning'),
    ]

    name = models.CharField(max_length=60, unique=True)
    slug = models.SlugField(max_length=70, unique=True, blank=True)
    description = models.TextField(blank=True, default='')
    badge_color = models.CharField(max_length=20, choices=BADGE_CHOICES, default='primary')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = 'Categories'
        ordering = ['name']

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Event(models.Model):
    """College event record with seat capacity, deadline, and poster support."""

    title = models.CharField(max_length=150)
    description = models.TextField()
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name='events')
    event_date = models.DateTimeField(db_index=True)
    registration_deadline = models.DateTimeField(null=True, blank=True)
    venue = models.CharField(max_length=150)
    seat_limit = models.PositiveIntegerField(default=100)
    available_seats = models.PositiveIntegerField(default=100)
    poster_image = models.ImageField(upload_to='event_posters/', null=True, blank=True)
    poster_url = models.URLField(max_length=500, blank=True, default='')
    is_active = models.BooleanField(default=True, db_index=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_events',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['event_date']
        indexes = [
            models.Index(fields=['category', 'event_date']),
            models.Index(fields=['is_active', 'event_date']),
        ]

    def clean(self):
        if self.seat_limit < 1:
            raise ValidationError({'seat_limit': 'Seat limit must be at least 1.'})
        if self.available_seats > self.seat_limit:
            raise ValidationError({'available_seats': 'Available seats cannot exceed seat limit.'})
        if self.registration_deadline and self.event_date and self.registration_deadline > self.event_date:
            raise ValidationError({'registration_deadline': 'Registration deadline cannot be after the event date.'})

    @property
    def is_registration_open(self):
        if not self.is_active or self.available_seats <= 0:
            return False
        now = timezone.now()
        if self.registration_deadline and now > self.registration_deadline:
            return False
        if self.event_date and now > self.event_date:
            return False
        return True

    def __str__(self):
        return f"{self.title} ({self.category.name})"

from django.urls import path
from .views import AdminAnalyticsView, ChatbotView, PublicStatsView

urlpatterns = [
    path('public/stats/', PublicStatsView.as_view(), name='public-stats'),
    path('admin/analytics/', AdminAnalyticsView.as_view(), name='admin-analytics'),
    path('chatbot/', ChatbotView.as_view(), name='chatbot'),
]

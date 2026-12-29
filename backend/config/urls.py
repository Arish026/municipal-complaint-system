"""
URL configuration for Municipal Complaint Management System (MCMS).
"""

from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse


def health_check(request):
    from django.db import connection
    from django.utils import timezone
    from complaints.models import Complaint, Department, Staff

    db_status = "connected"
    try:
        connection.ensure_connection()
    except Exception as e:
        db_status = f"error: {str(e)}"

    return JsonResponse(
        {
            "status": "healthy" if db_status == "connected" else "degraded",
            "service": "mcms-backend-api",
            "version": "1.0.0",
            "database": db_status,
            "timestamp": timezone.now().isoformat(),
            "counts": {
                "departments": Department.objects.count(),
                "complaints": Complaint.objects.count(),
                "staff": Staff.objects.count(),
            },
        }
    )


def api_root(request):
    return JsonResponse(
        {
            "service": "Municipal Complaint Management System (MCMS) API",
            "status": "running",
            "frontend_url": "http://localhost:3000",
            "endpoints": {
                "health": "/api/health/",
                "departments": "/api/departments/",
                "staff": "/api/staff/",
                "citizens": "/api/citizens/",
                "complaints": "/api/complaints/",
                "track": "/api/complaints/track/?id=1",
                "work_orders": "/api/work-orders/",
                "agent_alerts": "/api/agent/alerts/",
                "reports": "/api/reports/",
                "admin": "/admin/",
            },
        }
    )


urlpatterns = [
    path("", api_root, name="api_root"),
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health_check"),
    path("api/health", health_check),
    path("api/", include("complaints.urls")),
]

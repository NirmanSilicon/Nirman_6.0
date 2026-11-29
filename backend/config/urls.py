from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.routers import DefaultRouter
from core.api_state_views import StateView, VehiclesView, StopsView, SnapshotView, VersionView, SimulationBaselineView, SystemHealthView, DemoResetView
from core.api_health_views import TwinStatusView
from core.api_disruption_views import DisruptionListView, DisruptionSimulateView
from core.api_sandbox_views import SandboxGenerateView, SandboxApproveView

from core.views import StopViewSet, EdgeViewSet, RouteViewSet, VehicleViewSet, DisruptionViewSet
from prediction.views import ODDemandViewSet
from prediction.api_prediction_views import EarlyWarningView
from config.frontend_views import FrontendAppView

from core.api_navigation_views import BusListForNavigatorView, FindClearRouteView
from core.api_bus_availability_views import BusAvailabilityView
from core.api_auth_views import GoogleAuthView, EmailLoginView, EmailSignupView, CurrentUserView
from core.api_admin_views import (
    AdminOverviewView,
    AdminUsersView,
    AdminIncidentsListView,
    AdminIncidentDetailView,
    AdminIncidentApproveView,
    AdminIncidentRejectView,
    AdminIncidentRecommendView,
    AdminIncidentSimulateView,
    AdminIncidentApplyView,
    AdminAuditLogView,
    AdminScenarioResetView,
)
from optimization.api_rerouting_views import ReroutingScenariosView, ReroutingCalculateView

from core.api_recommendation_views import RecommendationAnalyzeView

# New Digital Twin expansion views
from simulation.api_views import (
    EventListView, ActiveEventsView,
    TicketingCurrentView, TicketingHistoricalView,
    ScheduleSimulateView, ScheduleCompareView,
    ScenarioSimulateView,
    # 5 Major Capabilities
    ScenarioIncidentView, ScenarioDetailView, ScenarioIncidentSimulateView,
    RecommendationSimulateView,
    WhatIfComparisonView, TimeTravelDigitalTwinView,
    # Ride-Hailing / On-Demand Mobility
    RideHailingRouteView,
)

router = DefaultRouter()
router.register(r'stops', StopViewSet)
router.register(r'edges', EdgeViewSet)
router.register(r'routes', RouteViewSet)
router.register(r'vehicles', VehicleViewSet)
router.register(r'disruptions', DisruptionViewSet)
router.register(r'demand', ODDemandViewSet)

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/disruptions/", DisruptionListView.as_view()),
    path("api/v1/disruptions/<int:pk>/simulate/", DisruptionSimulateView.as_view()),
    path("api/v1/navigation/buses/", BusListForNavigatorView.as_view()),
    path("api/v1/navigation/find-clear-route/", FindClearRouteView.as_view()),
    path("api/v1/navigation/bus-availability/", BusAvailabilityView.as_view()),
    path("api/v1/", include(router.urls)),
    
    # Prediction APIs
    path("api/v1/predictions/early-warnings/", EarlyWarningView.as_view()),
    
    # Live State APIs
    path("api/v1/twin/state/", StateView.as_view()),
    path("api/v1/twin/vehicles/", VehiclesView.as_view()),
    path("api/v1/twin/vehicles/<str:vehicle_id>/", VehiclesView.as_view()),
    path("api/v1/twin/stops/", StopsView.as_view()),
    path("api/v1/twin/version/", VersionView.as_view()),
    path("api/v1/twin/snapshots/", SnapshotView.as_view()),
    path("api/v1/twin/simulate-baseline/", SimulationBaselineView.as_view()),
    path("api/v1/twin/status/", TwinStatusView.as_view()),
    path("api/v1/sandbox/generate/", SandboxGenerateView.as_view()),
    path("api/v1/sandbox/<str:candidate_id>/approve/", SandboxApproveView.as_view()),
    path("api/v1/system/health/", SystemHealthView.as_view()),
    path("api/v1/system/demo-reset/", DemoResetView.as_view()),
    
    # Rerouting Pre-Action Sandbox APIs
    path("api/v1/rerouting/scenarios/", ReroutingScenariosView.as_view()),
    path("api/v1/rerouting/calculate/", ReroutingCalculateView.as_view()),

    # ── Digital Twin Expansion APIs ──
    # Events
    path("api/v1/events/", EventListView.as_view()),
    path("api/v1/events/active/", ActiveEventsView.as_view()),
    # Ticketing
    path("api/v1/ticketing/current/", TicketingCurrentView.as_view()),
    path("api/v1/ticketing/historical/", TicketingHistoricalView.as_view()),
    # Schedule Simulation
    path("api/v1/schedules/simulate/", ScheduleSimulateView.as_view()),
    path("api/v1/schedules/compare/", ScheduleCompareView.as_view()),
    # Scenario / What-If
    path("api/v1/scenarios/simulate/", ScenarioSimulateView.as_view()),

    # ── 5 Major Capabilities APIs ──
    # 1. Incident Injection / What-If Event Creator
    path("api/v1/scenarios/incidents/", ScenarioIncidentView.as_view()),
    path("api/v1/scenarios/<str:scenario_id>/", ScenarioDetailView.as_view()),
    path("api/v1/scenarios/<str:scenario_id>/simulate/", ScenarioIncidentSimulateView.as_view()),
    # 2. AI / Optimization Recommendation Engine
    path("api/v1/recommendations/analyze/", RecommendationAnalyzeView.as_view()),
    path("api/v1/recommendations/simulate/", RecommendationSimulateView.as_view()),
    # 4. Side-by-Side What-If Comparison
    path("api/v1/comparison/", WhatIfComparisonView.as_view()),
    # 5. Time-Travel Digital Twin
    path("api/v1/digital-twin/state/", TimeTravelDigitalTwinView.as_view()),

    # ── Ride-Hailing / On-Demand Mobility API ──
    path("api/v1/ride-hailing/route/", RideHailingRouteView.as_view()),

    # ── Authentication APIs (Google/Gmail & Email) ──
    path("api/v1/auth/google/", GoogleAuthView.as_view()),
    path("api/v1/auth/signup/", EmailSignupView.as_view()),
    path("api/v1/auth/login/", EmailLoginView.as_view()),
    path("api/v1/auth/me/", CurrentUserView.as_view()),

    # ── Admin Console Governance APIs ──
    path("api/v1/admin/overview/", AdminOverviewView.as_view()),
    path("api/v1/admin/users/", AdminUsersView.as_view()),
    path("api/v1/admin/incidents/", AdminIncidentsListView.as_view()),
    path("api/v1/admin/incidents/<str:incident_id>/", AdminIncidentDetailView.as_view()),
    path("api/v1/admin/incidents/<str:incident_id>/approve/", AdminIncidentApproveView.as_view()),
    path("api/v1/admin/incidents/<str:incident_id>/reject/", AdminIncidentRejectView.as_view()),
    path("api/v1/admin/incidents/<str:incident_id>/recommend/", AdminIncidentRecommendView.as_view()),
    path("api/v1/admin/incidents/<str:incident_id>/simulate/", AdminIncidentSimulateView.as_view()),
    path("api/v1/admin/incidents/<str:incident_id>/apply/", AdminIncidentApplyView.as_view()),
    path("api/v1/admin/scenarios/reset/", AdminScenarioResetView.as_view()),
    path("api/v1/admin/audit-log/", AdminAuditLogView.as_view()),
]

from django.views.static import serve

# Serve Vite's assets (JS/CSS/images) and Django static files in all environments (DEBUG=True & False)
urlpatterns += [
    re_path(r"^assets/(?P<path>.*)$", serve, {"document_root": settings.FRONTEND_DIST_DIR / "assets"}),
    re_path(r"^static/(?P<path>.*)$", serve, {"document_root": settings.STATIC_ROOT}),
]

# Catch-all: serve the SPA shell for any remaining route
urlpatterns += [
    re_path(r"^(?!api/|admin/|ws/|static/|assets/).*$", FrontendAppView.as_view()),
]


"""
Unit tests for Simulated Ride-Hailing / On-Demand Mobility.
"""

import pytest
from django.test import Client
from rest_framework.test import APIClient

from simulation.ride_hailing.provider import SimulatedRideHailingProvider


@pytest.mark.django_db
class TestRideHailingProvider:
    def test_simulated_provider_valid_route(self):
        provider = SimulatedRideHailingProvider()
        pickup = {"lat": 20.296, "lon": 85.824, "name": "Patia"}
        destination = {"lat": 20.350, "lon": 85.818, "name": "Railway Station"}
        
        result = provider.calculate_route(pickup, destination, time_str="10:30")
        assert result["success"] is True
        assert result["distance_km"] > 0
        assert result["estimated_time_min"] > 0
        assert len(result["route"]) >= 2
        assert len(result["alternatives"]) == 3
        assert result["provider"] == "SIMULATED_ON_DEMAND"

    def test_identical_pickup_destination_error(self):
        provider = SimulatedRideHailingProvider()
        pickup = {"lat": 20.296, "lon": 85.824, "name": "Point A"}
        destination = {"lat": 20.296, "lon": 85.824, "name": "Point A"}
        
        result = provider.calculate_route(pickup, destination)
        assert result["success"] is False
        assert "identical" in result["error"].lower() or "too close" in result["error"].lower()

    def test_ride_hailing_api_endpoint(self):
        client = APIClient()
        response = client.post(
            "/api/v1/ride-hailing/route/",
            {
                "pickup": {"lat": 20.296, "lon": 85.824, "name": "Master Canteen"},
                "destination": {"lat": 20.340, "lon": 85.810, "name": "Infocity"},
                "time": "10:30",
            },
            format="json"
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert "route" in data
        assert "distance_km" in data
        assert "estimated_time_min" in data

    def test_ride_hailing_api_missing_fields(self):
        client = APIClient()
        response = client.post(
            "/api/v1/ride-hailing/route/",
            {"pickup": {"lat": 20.296, "lon": 85.824}},
            format="json"
        )
        assert response.status_code == 400

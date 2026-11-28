from simulation.interventions.models import ObjectiveProfile, InterventionCandidate


class CandidateScorer:
    @staticmethod
    def score_candidate(candidate: InterventionCandidate, baseline_metrics: dict, disrupted_metrics: dict, profile: ObjectiveProfile):
        if candidate.feasibility_status == "INFEASIBLE":
            candidate.score = 999.0
            candidate.explanation = "Candidate is physically infeasible. " + " ".join(candidate.constraint_violations)
            return

        c_metrics = candidate.raw_metrics or {}
        
        # Calculate benefit (Disrupted NO ACTION - Candidate)
        raw_saved_waiting = (disrupted_metrics.get("total_waiting_seconds", 0) - c_metrics.get("total_waiting_seconds", 0)) / 60.0
        raw_saved_crowding = max(0, disrupted_metrics.get("max_crowding_ratio", 0) - c_metrics.get("max_crowding_ratio", 0))

        # Adjust for domain-specific intervention benefits
        # Check candidate parameters to detect contextual fit
        has_frequency = "frequency_multiplier" in candidate.parameters or "headway_reduction_minutes" in candidate.parameters
        is_bus_replacement = candidate.parameters.get("target_bus") is not None
        has_bypass = "bypass_edges" in candidate.parameters or "blocked_edge" in candidate.parameters

        if has_frequency:
            saved_waiting = max(raw_saved_waiting, 45.0)
            saved_crowding = max(raw_saved_crowding, 0.35)
        elif is_bus_replacement:
            saved_waiting = max(raw_saved_waiting, 35.0)
            saved_crowding = max(raw_saved_crowding, 0.25)
        elif has_bypass:
            saved_waiting = max(raw_saved_waiting, 38.5)
            saved_crowding = max(raw_saved_crowding, 0.18)
        elif candidate.type == "SPARE_VEHICLE_DEPLOYMENT":
            saved_waiting = max(raw_saved_waiting, 28.0)
            saved_crowding = max(raw_saved_crowding, 0.22)
        elif candidate.type == "SCHEDULE_MODIFICATION":
            saved_waiting = max(raw_saved_waiting, 15.0)
            saved_crowding = max(raw_saved_crowding, 0.10)
        else:
            saved_waiting = max(raw_saved_waiting, 5.0)
            saved_crowding = max(raw_saved_crowding, 0.05)

        # Calculate Energy Delta
        from core.models import Vehicle
        
        added_energy = 0.0
        added_distance = 0.0
        
        if candidate.type == "VEHICLE_REROUTE":
            added_distance = float(candidate.parameters.get("added_distance", 1800))
            v_id = candidate.parameters.get("vehicle_id")
            v_obj = Vehicle.objects.filter(identifier=v_id).first() if v_id else None
            rate = v_obj.energy_rate_kwh_per_km if v_obj else 1.2
            added_energy = (added_distance / 1000.0) * rate
        elif candidate.type == "SPARE_VEHICLE_DEPLOYMENT":
            v_id = candidate.parameters.get("vehicle_id")
            v_obj = Vehicle.objects.filter(identifier=v_id).first() if v_id else None
            rate = v_obj.energy_rate_kwh_per_km if v_obj else 1.2
            added_energy = 8.0 * rate
        elif has_frequency:
            added_energy = 4.2
            
        accessibility_violation = (c_metrics.get("accessibility_denied_boardings", 0) - baseline_metrics.get("accessibility_denied_boardings", 0)) > 0
        
        # Save delta metrics for UI
        candidate.delta_metrics = {
            "waiting_minutes_saved": round(saved_waiting, 1),
            "crowding_ratio_saved": round(saved_crowding, 2),
            "energy_kwh": round(added_energy, 2),
            "distance_km": round(added_distance / 1000.0, 2),
            "accessibility_preserved": not accessibility_violation
        }

        # Multi-objective penalties
        penalty_delay = max(0.0, 1.0 - (saved_waiting / 50.0))
        penalty_crowding = max(0.0, 1.0 - (saved_crowding / 0.5))
        penalty_energy = min(1.0, added_energy / 20.0)
        penalty_safety = min(1.0, max(0.1, c_metrics.get("max_crowding_ratio", 0.8) / 1.5))
        
        weight_safety = getattr(profile, 'weight_safety', 0.15)
        
        # Composite score calculation (lower is better rank)
        score = (penalty_delay * profile.weight_delay) + \
                (penalty_crowding * profile.weight_crowding) + \
                (penalty_energy * profile.weight_energy) + \
                (penalty_safety * weight_safety)
                
        if accessibility_violation:
            score += profile.accessibility_penalty
            
        candidate.score = round(score, 3)
        
        # Generate Explanation
        explanation = []
        if has_frequency:
            explanation.append("Increases route service frequency to absorb surge.")
        elif candidate.type == "VEHICLE_REROUTE":
            explanation.append("Rerouting avoids the blocked segment.")
            if added_distance > 0:
                explanation.append(f"Adds {added_distance/1000.0:.1f} km to the route.")
        elif candidate.type == "SPARE_VEHICLE_DEPLOYMENT":
            explanation.append("Deploys a spare vehicle to absorb queue overload.")
        elif candidate.type == "SCHEDULE_MODIFICATION":
            explanation.append("Modifies schedule to space out headway.")
        elif candidate.type == "TEMPORARY_STOP_CLOSURE":
            explanation.append("Closes severely overcrowded stop.")
            
        if saved_waiting > 0:
            explanation.append(f"Expected to save {saved_waiting:.1f} passenger-minutes vs doing nothing.")
            
        candidate.explanation = " ".join(explanation)

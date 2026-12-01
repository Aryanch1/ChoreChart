package com.aryanmouli.chorechart;

import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * ChoreChart endpoints. POST /api/split and POST /api/steps answer with a
 * live Gemini answer when GEMINI_API_KEY is set, and with the honest
 * rule-based demo answer otherwise — the app always says which mode
 * answered ("live" or "demo").
 */
@RestController
public class ChoreChartController {

  private final GeminiClient gemini;
  private final FairSplit fairSplit;
  private final ChoreSteps choreSteps;

  public ChoreChartController(GeminiClient gemini, FairSplit fairSplit, ChoreSteps choreSteps) {
    this.gemini = gemini;
    this.fairSplit = fairSplit;
    this.choreSteps = choreSteps;
  }

  @GetMapping({"/health", "/api/health"})
  public Map<String, String> health() {
    return Map.of("status", "ok", "app", "chorechart");
  }

  @PostMapping(value = "/api/split", consumes = MediaType.APPLICATION_JSON_VALUE)
  public ChoreChartDtos.SplitResponse split(@RequestBody ChoreChartDtos.SplitRequest request) {
    if (request == null
        || request.members() == null || request.members().isEmpty()) {
      // Nobody to assign to: empty assignments, score 0 (see FairSplit).
      return new ChoreChartDtos.SplitResponse(List.of(), 0, "demo");
    }
    if (gemini.isConfigured()) {
      try {
        return gemini.split(request);
      } catch (Exception e) {
        // Live failed — fall through to the demo splitter, never fail the request.
      }
    }
    ChoreChartDtos.SplitResponse demo =
        fairSplit.split(request.members(), request.chores(), request.history());
    return new ChoreChartDtos.SplitResponse(demo.assignments(), demo.fairnessScore(), "demo");
  }

  @PostMapping(value = "/api/steps", consumes = MediaType.APPLICATION_JSON_VALUE)
  public ChoreChartDtos.StepsResponse steps(@RequestBody ChoreChartDtos.StepsRequest request) {
    if (request == null
        || ((request.choreId() == null || request.choreId().isBlank())
            && (request.choreName() == null || request.choreName().isBlank()))) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
          "choreId or choreName is required");
    }
    if (gemini.isConfigured()) {
      try {
        return gemini.steps(request);
      } catch (Exception e) {
        // Live failed — fall through to the demo guide, never fail the request.
      }
    }
    ChoreChartDtos.StepsResponse demo = choreSteps.steps(
        request.choreId(), request.choreName(), request.difficulty(), request.minutes());
    return new ChoreChartDtos.StepsResponse(
        demo.choreId(), demo.choreName(), demo.steps(), demo.tools(),
        demo.minutes(), demo.difficulty(), "demo");
  }
}

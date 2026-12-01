package com.aryanmouli.chorechart;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Calls Google Gemini (gemini-3.5-flash-lite) through the OpenAI-compatible
 * endpoint, asking for a fair chore split or a how-to guide as strict JSON.
 *
 * <p>The API key comes from the GEMINI_API_KEY environment variable only —
 * it never appears in code, the repo, or the app, and it is never logged.
 * When no key is set, or the call fails, the caller falls back to the
 * rule-based demo logic instead of failing the request.
 */
@Service
public class GeminiClient {

  private static final String SPLIT_SYSTEM_PROMPT =
      "You are a fair household rota planner. The user gives you household members, chores "
          + "(each with minutes, effort 1-5 and difficulty easy/medium/hard) and past load per member in minutes. "
          + "Reply with ONLY a JSON object, no markdown fences, no extra text, with exactly these fields: "
          + "assignments (an array with one entry per chore, each with choreId, memberId and a one-line reason naming the member and why they got it), "
          + "fairnessScore (an integer from 0 to 100, 100 meaning perfectly even total load). "
          + "Balance total minutes per member, accounting for past load, so the least-loaded members get the most new work. "
          + "Assign every chore exactly once, to a member from the list. Never invent a member or a chore.";

  private static final String STEPS_SYSTEM_PROMPT =
      "You are a practical household helper explaining how to do a chore. "
          + "Reply with ONLY a JSON object, no markdown fences, no extra text, with exactly these fields: "
          + "steps (an array of 3-5 entries, each with title and detail, short practical steps in order), "
          + "tools (an array of the tools and supplies needed, at least one). "
          + "Use only the chore, difficulty and minutes given. Never invent a product name or a safety claim you cannot support. "
          + "Keep the steps safe and realistic for a normal home.";

  private final String apiKey;
  private final String model;
  private final String baseUrl;
  private final HttpClient http;
  private final ObjectMapper mapper;

  // @Autowired is required: the class also has a package-private
  // 5-arg constructor (used by unit tests), so without it Spring
  // falls back to looking for a no-arg constructor and boot fails.
  @Autowired
  public GeminiClient(
      @Value("${chorechart.gemini.api-key:}") String apiKey,
      @Value("${chorechart.gemini.model:gemini-3.5-flash-lite}") String model,
      @Value("${chorechart.gemini.base-url:https://generativelanguage.googleapis.com/v1beta/openai/}")
          String baseUrl) {
    this(apiKey, model, baseUrl, HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build(),
        new ObjectMapper());
  }

  GeminiClient(String apiKey, String model, String baseUrl, HttpClient http, ObjectMapper mapper) {
    this.apiKey = apiKey == null ? "" : apiKey.trim();
    this.model = model;
    this.baseUrl = baseUrl.endsWith("/") ? baseUrl : baseUrl + "/";
    this.http = http;
    this.mapper = mapper;
  }

  public boolean isConfigured() {
    return !apiKey.isBlank();
  }

  public ChoreChartDtos.SplitResponse split(ChoreChartDtos.SplitRequest req) throws Exception {
    if (!isConfigured()) {
      throw new IllegalStateException("GEMINI_API_KEY is not set");
    }
    String input = mapper.writeValueAsString(req);
    String json = chat(SPLIT_SYSTEM_PROMPT, input);
    JsonNode data = mapper.readTree(json);
    List<ChoreChartDtos.Assignment> assignments = new ArrayList<>();
    for (JsonNode node : data.path("assignments")) {
      String choreId = node.path("choreId").asText("");
      String memberId = node.path("memberId").asText("");
      String reason = node.path("reason").asText("");
      if (choreId.isBlank() || memberId.isBlank() || reason.isBlank()) {
        throw new IllegalStateException("Gemini returned an incomplete assignment");
      }
      assignments.add(new ChoreChartDtos.Assignment(choreId, memberId, reason));
    }
    int fairnessScore = data.path("fairnessScore").asInt(-1);
    if (assignments.isEmpty() || fairnessScore < 0 || fairnessScore > 100) {
      throw new IllegalStateException("Gemini returned an incomplete split");
    }
    return new ChoreChartDtos.SplitResponse(assignments, fairnessScore, "live");
  }

  public ChoreChartDtos.StepsResponse steps(ChoreChartDtos.StepsRequest req) throws Exception {
    if (!isConfigured()) {
      throw new IllegalStateException("GEMINI_API_KEY is not set");
    }
    String input = "Chore: " + (req.choreName() == null ? req.choreId() : req.choreName())
        + ". Difficulty: " + req.difficulty() + ". Minutes: " + req.minutes() + ".";
    String json = chat(STEPS_SYSTEM_PROMPT, input);
    JsonNode data = mapper.readTree(json);
    List<ChoreChartDtos.Step> steps = new ArrayList<>();
    for (JsonNode node : data.path("steps")) {
      String title = node.path("title").asText("");
      String detail = node.path("detail").asText("");
      if (!title.isBlank() && !detail.isBlank()) {
        steps.add(new ChoreChartDtos.Step(title, detail));
      }
    }
    List<String> tools = new ArrayList<>();
    for (JsonNode node : data.path("tools")) {
      if (node.isTextual() && !node.asText().isBlank()) tools.add(node.asText());
    }
    if (steps.isEmpty() || tools.isEmpty()) {
      throw new IllegalStateException("Gemini returned an incomplete guide");
    }
    String choreId = req.choreId() == null ? "" : req.choreId();
    String choreName = req.choreName() == null || req.choreName().isBlank()
        ? choreId : req.choreName();
    return new ChoreChartDtos.StepsResponse(
        choreId, choreName, steps, tools, req.minutes(),
        ChoreSteps.normalizeDifficulty(req.difficulty()), "live");
  }

  private String chat(String systemPrompt, String userText) throws Exception {
    String body = mapper.writeValueAsString(new ChatRequest(
        model,
        List.of(
            new ChatMessage("system", systemPrompt),
            new ChatMessage("user", userText)),
        0.3));
    HttpRequest request = HttpRequest.newBuilder()
        .uri(URI.create(baseUrl + "chat/completions"))
        .header("Content-Type", "application/json")
        .header("Authorization", "Bearer " + apiKey)
        .timeout(Duration.ofSeconds(30))
        .POST(HttpRequest.BodyPublishers.ofString(body))
        .build();
    HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
    if (response.statusCode() < 200 || response.statusCode() >= 300) {
      throw new IllegalStateException("Gemini returned HTTP " + response.statusCode());
    }
    JsonNode root = mapper.readTree(response.body());
    JsonNode content = root.path("choices").path(0).path("message").path("content");
    if (!content.isTextual()) {
      throw new IllegalStateException("Gemini returned no text content");
    }
    String json = content.asText().trim();
    if (json.startsWith("```")) {
      json = json.replaceFirst("(?s)^```(?:json)?\\s*", "").replaceFirst("(?s)\\s*```$", "");
    }
    return json;
  }

  private record ChatRequest(String model, List<ChatMessage> messages, double temperature) {}

  private record ChatMessage(String role, String content) {}
}

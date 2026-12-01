package com.aryanmouli.chorechart;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class ChoreChartControllerTest {

  @Autowired
  private MockMvc mockMvc;

  private static final String SAMPLE_SPLIT = """
      {
        "members": [
          {"id": "aryan", "name": "Aryan"},
          {"id": "priya", "name": "Priya"},
          {"id": "rahul", "name": "Rahul"},
          {"id": "meera", "name": "Meera"}
        ],
        "chores": [
          {"id": "dishes", "name": "Wash the dishes", "minutes": 15, "effort": 2, "difficulty": "easy"},
          {"id": "vacuum-living-room", "name": "Vacuum the living room", "minutes": 20, "effort": 3, "difficulty": "medium"},
          {"id": "clean-bathroom", "name": "Clean the bathroom", "minutes": 25, "effort": 4, "difficulty": "hard"},
          {"id": "laundry", "name": "Do the laundry", "minutes": 10, "effort": 2, "difficulty": "easy"},
          {"id": "take-out-bins", "name": "Take out the bins", "minutes": 5, "effort": 1, "difficulty": "easy"},
          {"id": "cook-dinner", "name": "Cook dinner", "minutes": 45, "effort": 4, "difficulty": "hard"},
          {"id": "wipe-kitchen", "name": "Wipe the kitchen", "minutes": 10, "effort": 2, "difficulty": "easy"},
          {"id": "water-plants", "name": "Water the plants", "minutes": 5, "effort": 1, "difficulty": "easy"}
        ],
        "history": [{"memberId": "aryan", "minutes": 30}]
      }
      """;

  @Test
  void healthReturnsOk() throws Exception {
    mockMvc.perform(get("/health"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.status").value("ok"))
        .andExpect(jsonPath("$.app").value("chorechart"));
  }

  @Test
  void splitReturnsFullShapeInDemoMode() throws Exception {
    mockMvc.perform(post("/api/split")
            .contentType(MediaType.APPLICATION_JSON)
            .content(SAMPLE_SPLIT))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.assignments", hasSize(8)))
        .andExpect(jsonPath("$.assignments[0].choreId").exists())
        .andExpect(jsonPath("$.assignments[0].memberId").exists())
        .andExpect(jsonPath("$.assignments[0].reason").exists())
        .andExpect(jsonPath("$.fairnessScore").exists())
        .andExpect(jsonPath("$.mode").value("demo"));
  }

  @Test
  void splitEmptyMembersReturnsEmptyAssignmentsAndZero() throws Exception {
    mockMvc.perform(post("/api/split")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"members\": [], \"chores\": [], \"history\": []}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.assignments", hasSize(0)))
        .andExpect(jsonPath("$.fairnessScore").value(0))
        .andExpect(jsonPath("$.mode").value("demo"));
  }

  @Test
  void stepsDishesReturnsCompleteGuide() throws Exception {
    mockMvc.perform(post("/api/steps")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"choreId\": \"dishes\", \"choreName\": \"Wash the dishes\", \"difficulty\": \"easy\", \"minutes\": 15}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.choreId").value("dishes"))
        .andExpect(jsonPath("$.choreName").value("Wash the dishes"))
        .andExpect(jsonPath("$.steps").isNotEmpty())
        .andExpect(jsonPath("$.tools").isNotEmpty())
        .andExpect(jsonPath("$.minutes").value(15))
        .andExpect(jsonPath("$.difficulty").value("easy"))
        .andExpect(jsonPath("$.mode").value("demo"));
  }

  @Test
  void stepsUnknownChoreStillReturnsGuide() throws Exception {
    mockMvc.perform(post("/api/steps")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"choreId\": \"mop-garage\", \"choreName\": \"Mop the garage\", \"difficulty\": \"hard\", \"minutes\": 30}"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.steps").isNotEmpty())
        .andExpect(jsonPath("$.tools").isNotEmpty())
        .andExpect(jsonPath("$.mode").value("demo"));
  }

  @Test
  void splitMalformedJsonReturns400() throws Exception {
    mockMvc.perform(post("/api/split")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{not json"))
        .andExpect(status().isBadRequest());
  }

  @Test
  void stepsMalformedJsonReturns400() throws Exception {
    mockMvc.perform(post("/api/steps")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{not json"))
        .andExpect(status().isBadRequest());
  }

  @Test
  void stepsWithoutChoreReturns400() throws Exception {
    mockMvc.perform(post("/api/steps")
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"difficulty\": \"easy\", \"minutes\": 10}"))
        .andExpect(status().isBadRequest());
  }

  @Test
  void directControllerHealthWithoutKeyReturnsDemo() {
    // No API key configured, so the controller must take the demo path.
    GeminiClient gemini = new GeminiClient("", "gemini-3.5-flash-lite",
        "https://generativelanguage.googleapis.com/v1beta/openai/",
        HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build(),
        new ObjectMapper());
    ChoreChartController controller =
        new ChoreChartController(gemini, new FairSplit(), new ChoreSteps());
    Map<String, String> health = controller.health();
    assertEquals("ok", health.get("status"));
    assertEquals("chorechart", health.get("app"));
  }
}

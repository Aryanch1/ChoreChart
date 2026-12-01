package com.aryanmouli.chorechart;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class ChoreStepsTest {

  private final ChoreSteps steps = new ChoreSteps();

  @Test
  void everyKnownChoreReturnsCompleteStepsAndTools() {
    for (String id : ChoreSteps.knownChoreIds()) {
      ChoreChartDtos.StepsResponse r = steps.steps(id, null, "medium", 20.0);
      assertEquals(id, r.choreId());
      assertTrue(r.steps().size() >= 3, id + " had " + r.steps().size() + " steps");
      assertFalse(r.tools().isEmpty(), id + " had no tools");
      for (ChoreChartDtos.Step step : r.steps()) {
        assertFalse(step.title().isBlank(), id + " had a blank step title");
        assertFalse(step.detail().isBlank(), id + " had a blank step detail");
      }
      assertEquals("demo", r.mode());
    }
  }

  @Test
  void eightKnownChoresExist() {
    assertEquals(8, ChoreSteps.knownChoreIds().size());
    for (String id : new String[]{"dishes", "vacuum-living-room", "clean-bathroom", "laundry",
        "take-out-bins", "cook-dinner", "wipe-kitchen", "water-plants"}) {
      assertTrue(ChoreSteps.knownChoreIds().contains(id), "missing known chore " + id);
    }
  }

  @Test
  void unknownChoreFallbackIsNeverEmpty() {
    ChoreChartDtos.StepsResponse r =
        steps.steps("mop-garage", "Mop the garage", "hard", 30.0);
    assertEquals("mop-garage", r.choreId());
    assertEquals("Mop the garage", r.choreName());
    assertFalse(r.steps().isEmpty());
    assertFalse(r.tools().isEmpty());
    assertEquals(30.0, r.minutes());
    assertEquals("hard", r.difficulty());
    assertEquals("demo", r.mode());
  }

  @Test
  void minutesAndDifficultyAreEchoed() {
    ChoreChartDtos.StepsResponse r = steps.steps("dishes", "Wash the dishes", "easy", 12.0);
    assertEquals(12.0, r.minutes());
    assertEquals("easy", r.difficulty());
    assertEquals("Wash the dishes", r.choreName());
  }

  @Test
  void unknownDifficultyDefaultsToMedium() {
    ChoreChartDtos.StepsResponse r = steps.steps("dishes", null, "brutal", 15.0);
    assertEquals("medium", r.difficulty());
    ChoreChartDtos.StepsResponse r2 = steps.steps("dishes", null, null, 15.0);
    assertEquals("medium", r2.difficulty());
  }

  @Test
  void missingMinutesFallBackToChoreDefault() {
    ChoreChartDtos.StepsResponse r = steps.steps("dishes", null, "easy", null);
    assertEquals(15.0, r.minutes());
    ChoreChartDtos.StepsResponse r2 = steps.steps("cook-dinner", null, "hard", 0.0);
    assertEquals(45.0, r2.minutes());
  }

  @Test
  void nameOnlyLookupFindsKnownChore() {
    ChoreChartDtos.StepsResponse r = steps.steps(null, "Vacuum the living room", "medium", 20.0);
    assertEquals("vacuum-living-room", r.choreId());
    assertTrue(r.steps().size() >= 3);
  }
}

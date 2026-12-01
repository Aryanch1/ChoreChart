package com.aryanmouli.chorechart;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

class FairSplitTest {

  private final FairSplit splitter = new FairSplit();

  private static List<ChoreChartDtos.Member> fourMembers() {
    return List.of(
        new ChoreChartDtos.Member("aryan", "Aryan"),
        new ChoreChartDtos.Member("priya", "Priya"),
        new ChoreChartDtos.Member("rahul", "Rahul"),
        new ChoreChartDtos.Member("meera", "Meera"));
  }

  private static List<ChoreChartDtos.Chore> eightChores() {
    return List.of(
        new ChoreChartDtos.Chore("dishes", "Wash the dishes", 15.0, 2, "easy"),
        new ChoreChartDtos.Chore("vacuum-living-room", "Vacuum the living room", 20.0, 3, "medium"),
        new ChoreChartDtos.Chore("clean-bathroom", "Clean the bathroom", 25.0, 4, "hard"),
        new ChoreChartDtos.Chore("laundry", "Do the laundry", 10.0, 2, "easy"),
        new ChoreChartDtos.Chore("take-out-bins", "Take out the bins", 5.0, 1, "easy"),
        new ChoreChartDtos.Chore("cook-dinner", "Cook dinner", 45.0, 4, "hard"),
        new ChoreChartDtos.Chore("wipe-kitchen", "Wipe the kitchen", 10.0, 2, "easy"),
        new ChoreChartDtos.Chore("water-plants", "Water the plants", 5.0, 1, "easy"));
  }

  @Test
  void balancedAssignmentCoversEveryChoreOnce() {
    ChoreChartDtos.SplitResponse r = splitter.split(fourMembers(), eightChores(), List.of());
    assertEquals(8, r.assignments().size());
    assertEquals(8, r.assignments().stream().map(ChoreChartDtos.Assignment::choreId)
        .collect(Collectors.toSet()).size());
    assertEquals("demo", r.mode());
  }

  @Test
  void balancedAssignmentKeepsLoadsClose() {
    ChoreChartDtos.SplitResponse r = splitter.split(fourMembers(), eightChores(), List.of());
    Map<String, Double> loads = new java.util.HashMap<>();
    for (ChoreChartDtos.Chore chore : eightChores()) loads.put(chore.id(), chore.minutes());
    Map<String, Double> perMember = new java.util.HashMap<>();
    for (ChoreChartDtos.Assignment a : r.assignments()) {
      perMember.merge(a.memberId(), loads.get(a.choreId()), Double::sum);
    }
    // 135 minutes across 4 members: the spread should stay under one big chore.
    double max = perMember.values().stream().mapToDouble(Double::doubleValue).max().orElse(0);
    double min = perMember.values().stream().mapToDouble(Double::doubleValue).min().orElse(0);
    assertTrue(max - min <= 45, "spread was " + (max - min));
    assertTrue(r.fairnessScore() >= 50, "score was " + r.fairnessScore());
  }

  @Test
  void historyWeightingSteersWorkAwayFromLoadedMember() {
    // Aryan already did 120 minutes; the others did nothing.
    List<ChoreChartDtos.HistoryEntry> history =
        List.of(new ChoreChartDtos.HistoryEntry("aryan", 120.0));
    ChoreChartDtos.SplitResponse r = splitter.split(fourMembers(), eightChores(), history);
    long aryanChores = r.assignments().stream()
        .filter(a -> a.memberId().equals("aryan")).count();
    // The heaviest chores (cook-dinner 45, clean-bathroom 25) must not go to Aryan.
    assertTrue(r.assignments().stream()
        .filter(a -> a.choreId().equals("cook-dinner") || a.choreId().equals("clean-bathroom"))
        .noneMatch(a -> a.memberId().equals("aryan")));
    assertTrue(aryanChores <= 2, "Aryan got " + aryanChores + " chores despite 120 min history");
  }

  @Test
  void emptyMembersGivesEmptyAssignmentsAndZero() {
    ChoreChartDtos.SplitResponse r = splitter.split(List.of(), eightChores(), List.of());
    assertTrue(r.assignments().isEmpty());
    assertEquals(0, r.fairnessScore());
  }

  @Test
  void singleMemberGetsAllChoresAndScores100() {
    List<ChoreChartDtos.Member> one = List.of(new ChoreChartDtos.Member("aryan", "Aryan"));
    ChoreChartDtos.SplitResponse r = splitter.split(one, eightChores(), List.of());
    assertEquals(8, r.assignments().size());
    assertTrue(r.assignments().stream().allMatch(a -> a.memberId().equals("aryan")));
    assertEquals(100, r.fairnessScore());
  }

  @Test
  void emptyChoresGivesEmptyAssignmentsAnd100() {
    ChoreChartDtos.SplitResponse r = splitter.split(fourMembers(), List.of(), List.of());
    assertTrue(r.assignments().isEmpty());
    assertEquals(100, r.fairnessScore());
  }

  @Test
  void fairnessScoreStaysInBounds() {
    assertEquals(100, FairSplit.fairnessScore(List.of(30.0, 30.0, 30.0, 30.0)));
    assertEquals(0, FairSplit.fairnessScore(List.of(60.0, 0.0)));
    assertEquals(100, FairSplit.fairnessScore(List.of(0.0, 0.0)));
    int score = FairSplit.fairnessScore(List.of(50.0, 20.0, 10.0));
    assertTrue(score >= 0 && score <= 100, "score was " + score);
  }

  @Test
  void fairnessScoreFallsAsSpreadGrows() {
    int even = FairSplit.fairnessScore(List.of(30.0, 30.0, 30.0));
    int uneven = FairSplit.fairnessScore(List.of(60.0, 20.0, 10.0));
    int worst = FairSplit.fairnessScore(List.of(90.0, 0.0, 0.0));
    assertTrue(even > uneven, "even=" + even + " uneven=" + uneven);
    assertTrue(uneven > worst, "uneven=" + uneven + " worst=" + worst);
    assertEquals(100, even);
    assertEquals(0, worst);
  }

  @Test
  void everyReasonNamesItsMember() {
    ChoreChartDtos.SplitResponse r = splitter.split(fourMembers(), eightChores(), List.of());
    Map<String, String> names = fourMembers().stream()
        .collect(Collectors.toMap(ChoreChartDtos.Member::id, ChoreChartDtos.Member::name));
    for (ChoreChartDtos.Assignment a : r.assignments()) {
      assertTrue(a.reason().contains(names.get(a.memberId())),
          "reason did not name the member: " + a.reason());
      assertTrue(!a.reason().isBlank());
    }
  }
}

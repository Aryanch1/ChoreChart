package com.aryanmouli.chorechart;

import java.util.List;

/** Request/response shapes for the ChoreChart service. */
public final class ChoreChartDtos {
  private ChoreChartDtos() {}

  public record Member(String id, String name) {}

  public record Chore(String id, String name, Double minutes, Integer effort, String difficulty) {}

  public record HistoryEntry(String memberId, Double minutes) {}

  public record SplitRequest(List<Member> members, List<Chore> chores, List<HistoryEntry> history) {}

  public record Assignment(String choreId, String memberId, String reason) {}

  public record SplitResponse(List<Assignment> assignments, int fairnessScore, String mode) {}

  public record StepsRequest(String choreId, String choreName, String difficulty, Double minutes) {}

  public record Step(String title, String detail) {}

  public record StepsResponse(
      String choreId,
      String choreName,
      List<Step> steps,
      List<String> tools,
      Double minutes,
      String difficulty,
      String mode) {}
}

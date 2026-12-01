package com.aryanmouli.chorechart;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Pure rule-based fair-split engine for household chores.
 *
 * <p>No Spring (or any framework) dependencies: this class is plain
 * Java on purpose, so the app's on-device demo splitter can mirror
 * these exact rules.
 *
 * <p>How it works: every member starts with the load from their
 * history (minutes already done). Chores are taken heaviest first —
 * weight is minutes times effort (1-5) times a difficulty factor
 * (easy 1, medium 1.5, hard 2) — and each chore goes to the member
 * with the lowest total load so far (history minutes plus minutes
 * already assigned this round). That greedy least-loaded-first pass
 * keeps the final loads as even as the chore sizes allow.
 *
 * <p>Fairness score: 100 means every member ends with exactly the
 * same total load; the score falls as the spread between the most
 * and least loaded member grows, reaching 0 only when one member
 * carries everything while another carries nothing.
 *
 * <p>Edge cases, all documented in the API: no members means there
 * is nobody to assign to, so the result is empty assignments with a
 * score of 0; no chores means nothing to split, so the result is
 * empty assignments with a score of 100; a single member gets every
 * chore and scores 100.
 */
public class FairSplit {

  /** Difficulty multipliers used to weight chores heaviest-first. */
  static double difficultyWeight(String difficulty) {
    if (difficulty == null) return 1.5;
    return switch (difficulty.trim().toLowerCase()) {
      case "easy" -> 1.0;
      case "hard" -> 2.0;
      default -> 1.5; // "medium" and anything unrecognised
    };
  }

  static int effortOrDefault(Integer effort) {
    if (effort == null || effort < 1 || effort > 5) return 3;
    return effort;
  }

  static double minutesOrDefault(Double minutes) {
    if (minutes == null || minutes < 0) return 0;
    return minutes;
  }

  /** Weight used only to order chores heaviest first; loads stay in minutes. */
  static double choreWeight(ChoreChartDtos.Chore chore) {
    return minutesOrDefault(chore.minutes())
        * effortOrDefault(chore.effort())
        * difficultyWeight(chore.difficulty());
  }

  /**
   * Split the chores across the members.
   *
   * @param members members to share the work; may be empty
   * @param chores chores to assign; may be empty
   * @param history past load per member, in minutes; may be null or empty
   * @return assignments plus a fairness score from 0 to 100
   */
  public ChoreChartDtos.SplitResponse split(
      List<ChoreChartDtos.Member> members,
      List<ChoreChartDtos.Chore> chores,
      List<ChoreChartDtos.HistoryEntry> history) {
    List<ChoreChartDtos.Member> safeMembers = members == null ? List.of() : members;
    List<ChoreChartDtos.Chore> safeChores = chores == null ? List.of() : chores;

    if (safeMembers.isEmpty()) {
      // Nobody to assign to: empty assignments, score 0.
      return new ChoreChartDtos.SplitResponse(List.of(), 0, "demo");
    }
    if (safeChores.isEmpty()) {
      // Nothing to split: empty assignments, perfectly even by default.
      return new ChoreChartDtos.SplitResponse(List.of(), 100, "demo");
    }

    // Starting load per member, from history.
    Map<String, Double> load = new HashMap<>();
    Map<String, Integer> assignedCount = new HashMap<>();
    for (ChoreChartDtos.Member member : safeMembers) {
      load.put(member.id(), 0.0);
      assignedCount.put(member.id(), 0);
    }
    if (history != null) {
      for (ChoreChartDtos.HistoryEntry entry : history) {
        if (entry == null || entry.memberId() == null) continue;
        if (!load.containsKey(entry.memberId())) continue; // unknown member: ignore
        load.merge(entry.memberId(), minutesOrDefault(entry.minutes()), Double::sum);
      }
    }

    // Heaviest chores first, so the big jobs land while loads are still even.
    List<ChoreChartDtos.Chore> ordered = new ArrayList<>(safeChores);
    ordered.sort(Comparator.comparingDouble(FairSplit::choreWeight).reversed());

    List<ChoreChartDtos.Assignment> assignments = new ArrayList<>();
    for (ChoreChartDtos.Chore chore : ordered) {
      ChoreChartDtos.Member lightest = null;
      for (ChoreChartDtos.Member member : safeMembers) {
        if (lightest == null
            || load.get(member.id()) < load.get(lightest.id())
            || (load.get(member.id()).equals(load.get(lightest.id()))
                && assignedCount.get(member.id()) < assignedCount.get(lightest.id()))) {
          lightest = member;
        }
      }
      double choreMinutes = minutesOrDefault(chore.minutes());
      double loadBefore = load.get(lightest.id());
      load.merge(lightest.id(), choreMinutes, Double::sum);
      assignedCount.merge(lightest.id(), 1, Integer::sum);
      String displayName = chore.name() == null || chore.name().isBlank()
          ? chore.id() : chore.name();
      String reason = lightest.name() + " takes " + displayName
          + " — lightest total load so far (" + formatMinutes(loadBefore) + " min).";
      assignments.add(new ChoreChartDtos.Assignment(chore.id(), lightest.id(), reason));
    }

    int score = fairnessScore(load.values());
    return new ChoreChartDtos.SplitResponse(List.copyOf(assignments), score, "demo");
  }

  /** 100 when all loads are equal; lower as the spread between min and max grows. */
  static int fairnessScore(java.util.Collection<Double> loads) {
    if (loads == null || loads.isEmpty()) return 0;
    double min = Double.MAX_VALUE;
    double max = 0;
    for (double load : loads) {
      min = Math.min(min, load);
      max = Math.max(max, load);
    }
    if (max <= 0) return 100; // nobody did anything: trivially even
    double score = 100.0 * (1.0 - (max - min) / max);
    return (int) Math.round(Math.max(0, Math.min(100, score)));
  }

  private static String formatMinutes(double minutes) {
    if (minutes == Math.floor(minutes)) return String.valueOf((int) minutes);
    return String.valueOf(minutes);
  }
}

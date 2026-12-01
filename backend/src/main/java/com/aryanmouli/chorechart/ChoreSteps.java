package com.aryanmouli.chorechart;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Pure rule-based how-to guide for household chores.
 *
 * <p>No Spring (or any framework) dependencies: this class is plain
 * Java on purpose, so the app's on-device demo guide can mirror
 * these exact steps.
 *
 * <p>Eight chores have a full written guide (dishes, vacuum the
 * living room, clean the bathroom, laundry, take out the bins, cook
 * dinner, wipe the kitchen, water the plants). Any other chore gets
 * a generic guide built from its name, difficulty and minutes, so
 * the answer is never empty — it just says less about the specifics.
 */
public class ChoreSteps {

  /** One written guide: steps plus the tools it needs. */
  public record ChoreGuide(List<ChoreChartDtos.Step> steps, List<String> tools, double defaultMinutes) {}

  static final Map<String, ChoreGuide> KNOWN = new LinkedHashMap<>();

  static {
    KNOWN.put("dishes", new ChoreGuide(
        List.of(
            new ChoreChartDtos.Step("Scrape and stack",
                "Scrape food scraps into the bin and stack dishes by type so nothing chips."),
            new ChoreChartDtos.Step("Fill the sink",
                "Fill the sink with hot water and a squirt of dish soap."),
            new ChoreChartDtos.Step("Wash glasses first",
                "Wash glasses first, then plates and cutlery, saving greasy pans for last."),
            new ChoreChartDtos.Step("Rinse and rack",
                "Rinse each item under clean hot water and stand it in the rack to drain."),
            new ChoreChartDtos.Step("Dry and put away",
                "Dry with a clean towel and put everything back in its cupboard.")),
        List.of("Dish soap", "Sponge", "Dish rack", "Drying towel"),
        15));
    KNOWN.put("vacuum-living-room", new ChoreGuide(
        List.of(
            new ChoreChartDtos.Step("Clear the floor",
                "Pick up shoes, toys and cables so the vacuum can reach the whole floor."),
            new ChoreChartDtos.Step("Vacuum the main area",
                "Vacuum in slow, overlapping rows, going with the pile of the carpet or rug."),
            new ChoreChartDtos.Step("Edges and under furniture",
                "Use the crevice tool along skirting boards and under sofas and chairs."),
            new ChoreChartDtos.Step("Empty the vacuum",
                "Empty the dust bin or bag and check the brush roll for tangled hair."),
            new ChoreChartDtos.Step("Put it away",
                "Wind the cord, park the vacuum in its spot and check the floor looks even.")),
        List.of("Vacuum cleaner", "Crevice tool", "Dustpan and brush"),
        20));
    KNOWN.put("clean-bathroom", new ChoreGuide(
        List.of(
            new ChoreChartDtos.Step("Clear and spray",
                "Clear bottles and towels off surfaces, then spray the sink, bath and tiles with bathroom cleaner and leave it to work."),
            new ChoreChartDtos.Step("Clean the toilet",
                "Scrub the bowl with the toilet brush and toilet cleaner, then wipe the seat and outside with cleaner."),
            new ChoreChartDtos.Step("Scrub sink and bath",
                "Scrub the sink, taps and bath, then rinse everything with clean water."),
            new ChoreChartDtos.Step("Wipe the mirror",
                "Wipe the mirror with glass cleaner and a lint-free cloth until it is streak-free."),
            new ChoreChartDtos.Step("Mop and finish",
                "Mop the floor, hang fresh towels, and empty the bin.")),
        List.of("Bathroom cleaner", "Toilet brush", "Cloths", "Rubber gloves", "Mop"),
        25));
    KNOWN.put("laundry", new ChoreGuide(
        List.of(
            new ChoreChartDtos.Step("Sort the load",
                "Sort clothes by colour and fabric: whites, darks, and delicates apart."),
            new ChoreChartDtos.Step("Load the machine",
                "Load the drum loosely, add detergent, and pick the right cycle and temperature."),
            new ChoreChartDtos.Step("Dry it",
                "Hang washing on the line or rack, or tumble dry on a suitable heat."),
            new ChoreChartDtos.Step("Fold and put away",
                "Fold or hang each item and put it back in its drawer or wardrobe.")),
        List.of("Laundry detergent", "Laundry basket", "Drying rack"),
        10));
    KNOWN.put("take-out-bins", new ChoreGuide(
        List.of(
            new ChoreChartDtos.Step("Tie the bags",
                "Tie each full bin bag closed and take it out of the bin."),
            new ChoreChartDtos.Step("Put in a fresh bag",
                "Line each bin with a fresh bag so it is ready for the next use."),
            new ChoreChartDtos.Step("Wheel bins to the kerb",
                "Wheel the outside bins to the kerb the night before collection day."),
            new ChoreChartDtos.Step("Wash your hands",
                "Wash your hands well when you are done.")),
        List.of("Bin bags", "Rubber gloves"),
        5));
    KNOWN.put("cook-dinner", new ChoreGuide(
        List.of(
            new ChoreChartDtos.Step("Plan and prep",
                "Decide the dish, read the recipe through once, and wash and chop the ingredients."),
            new ChoreChartDtos.Step("Cook in order",
                "Start whatever takes longest first, then cook the rest so everything finishes together."),
            new ChoreChartDtos.Step("Taste and season",
                "Taste before serving and adjust salt, spice and seasoning."),
            new ChoreChartDtos.Step("Serve and clear up",
                "Serve the meal, then wash up and wipe the counters while food is still fresh in mind.")),
        List.of("Chopping board", "Knife", "Pan", "Spatula", "Cooking oil"),
        45));
    KNOWN.put("wipe-kitchen", new ChoreGuide(
        List.of(
            new ChoreChartDtos.Step("Clear the counters",
                "Move everything off the counters and put away anything that does not belong there."),
            new ChoreChartDtos.Step("Spray and wipe",
                "Spray counters and the hob with all-purpose cleaner and wipe with a damp cloth."),
            new ChoreChartDtos.Step("Clean the sink",
                "Scrub the sink and taps, then rinse and dry them so no water marks are left."),
            new ChoreChartDtos.Step("Finish the floor",
                "Sweep crumbs into a dustpan and spot-mop any spills.")),
        List.of("All-purpose cleaner", "Cloth", "Sponge", "Dustpan and brush"),
        10));
    KNOWN.put("water-plants", new ChoreGuide(
        List.of(
            new ChoreChartDtos.Step("Check the soil",
                "Push a finger about an inch into the soil — water only if it feels dry."),
            new ChoreChartDtos.Step("Water slowly",
                "Water at the base of each plant until a little runs out of the drainage holes, then stop."),
            new ChoreChartDtos.Step("Wipe the leaves",
                "Wipe dusty leaves with a damp cloth so the plant can breathe."),
            new ChoreChartDtos.Step("Tip away standing water",
                "Empty any water sitting in saucers so roots do not rot.")),
        List.of("Watering can", "Cloth"),
        5));
  }

  /** All known chore ids, for tests and for the app's chore picker. */
  public static List<String> knownChoreIds() {
    return List.copyOf(KNOWN.keySet());
  }

  static String normalizeId(String value) {
    if (value == null) return "";
    return value.toLowerCase(Locale.ROOT)
        .replace('_', ' ')
        .replaceAll("[^a-z0-9 ]", " ")
        .replaceAll("\\s+", " ")
        .trim()
        .replace(' ', '-');
  }

  static String normalizeDifficulty(String difficulty) {
    if (difficulty == null) return "medium";
    String d = difficulty.trim().toLowerCase(Locale.ROOT);
    if (d.equals("easy") || d.equals("medium") || d.equals("hard")) return d;
    return "medium";
  }

  /**
   * Build the how-to guide for a chore.
   *
   * @param choreId machine id such as "dishes"; may be blank if choreName is given
   * @param choreName display name such as "Wash the dishes"; used for the generic fallback
   * @param difficulty "easy", "medium" or "hard"; anything else becomes "medium"
   * @param minutes expected time; null or zero falls back to the chore's default
   * @return a complete guide: steps and tools are never empty, minutes and difficulty are echoed
   */
  public ChoreChartDtos.StepsResponse steps(
      String choreId, String choreName, String difficulty, Double minutes) {
    String id = normalizeId(choreId);
    String name = choreName == null || choreName.isBlank()
        ? (id.isBlank() ? "Chore" : prettifyId(id))
        : choreName.trim();
    String diff = normalizeDifficulty(difficulty);

    String matchedId = KNOWN.containsKey(id) ? id : null;
    if (matchedId == null) {
      // Try matching on the name too, e.g. choreName "Vacuum living room",
      // ignoring a stray "the" ("Vacuum the living room").
      String nameId = normalizeId(name);
      if (KNOWN.containsKey(nameId)) {
        matchedId = nameId;
      } else {
        String noThe = nameId.replace("-the-", "-").replaceFirst("^the-", "");
        if (KNOWN.containsKey(noThe)) matchedId = noThe;
      }
    }
    ChoreGuide guide = matchedId == null ? null : KNOWN.get(matchedId);

    List<ChoreChartDtos.Step> steps;
    List<String> tools;
    double resolvedMinutes;
    if (guide != null) {
      steps = guide.steps();
      tools = guide.tools();
      resolvedMinutes = (minutes == null || minutes <= 0) ? guide.defaultMinutes() : minutes;
    } else {
      // Generic fallback: built from the name, difficulty and minutes, never empty.
      String minutesText = (minutes == null || minutes <= 0)
          ? "about " + diff + " effort" : "about " + formatMinutes(minutes) + " minutes";
      steps = List.of(
          new ChoreChartDtos.Step("Get ready",
              "Gather what you need for " + name + " and clear the area first."),
          new ChoreChartDtos.Step("Do the main job",
              "Work through " + name + " steadily, " + minutesText + " at " + diff + " effort."),
          new ChoreChartDtos.Step("Check your work",
              "Look over the result and redo any spots you missed."),
          new ChoreChartDtos.Step("Tidy up",
              "Put the tools away and leave the area clean and ready for next time."));
      tools = List.of("All-purpose cleaner", "Cloth", "Rubber gloves", "Bucket");
      resolvedMinutes = (minutes == null || minutes <= 0) ? 15 : minutes;
    }

    return new ChoreChartDtos.StepsResponse(
        matchedId != null ? matchedId : (id.isBlank() ? normalizeId(name) : id),
        name,
        List.copyOf(steps),
        List.copyOf(tools),
        resolvedMinutes,
        diff,
        "demo");
  }

  private static String prettifyId(String id) {
    String[] words = id.split("-");
    List<String> parts = new ArrayList<>();
    for (String word : words) {
      if (word.isEmpty()) continue;
      parts.add(word.substring(0, 1).toUpperCase(Locale.ROOT) + word.substring(1));
    }
    return String.join(" ", parts);
  }

  private static String formatMinutes(double minutes) {
    if (minutes == Math.floor(minutes)) return String.valueOf((int) minutes);
    return String.valueOf(minutes);
  }
}

package com.aryanmouli.chorechart;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

/**
 * ChoreChart backend: suggests a fair split of household chores and
 * gives step-by-step how-to guides. Copyright (c) Aryanmouli Cherupalli.
 */
@SpringBootApplication
public class ChoreChartApplication {
  public static void main(String[] args) {
    SpringApplication.run(ChoreChartApplication.class, args);
  }

  /**
   * FairSplit and ChoreSteps are plain Java classes with no Spring
   * dependencies, so the app's on-device demo logic can mirror them
   * exactly. They are exposed as beans here so the controller can
   * receive them by constructor injection.
   */
  @Bean
  public FairSplit fairSplit() {
    return new FairSplit();
  }

  @Bean
  public ChoreSteps choreSteps() {
    return new ChoreSteps();
  }
}

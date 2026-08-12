"use client";

import { useMutation } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { generateAssessment, wait } from "../api";
import { AnalysisStepId, Coordinates } from "../types";

interface RunArgs {
  coords: Coordinates;
  locationLabel: string;
}

/**
 * Wraps the mock assessment call in a staged pipeline so the UI can show
 * "Extracting satellite vector... / Fetching soil profiles... / Running
 * similarity engine..." with a currently-active step, rather than a single
 * opaque spinner.
 */
export function useAssessment() {
  const [activeStep, setActiveStep] = useState<AnalysisStepId | null>(null);

  const runStages = useCallback(async ({ coords, locationLabel }: RunArgs) => {
    setActiveStep("extracting-vector");
    await wait(750);

    setActiveStep("fetching-soil");
    await wait(900);

    setActiveStep("running-similarity");
    const result = await generateAssessment(coords, locationLabel);
    await wait(500);

    setActiveStep(null);
    return result;
  }, []);

  const mutation = useMutation({
    mutationFn: runStages,
    onError: () => setActiveStep(null),
  });

  return {
    runAssessment: mutation.mutate,
    result: mutation.data,
    isPending: mutation.isPending,
    isError: mutation.isError,
    error: mutation.error as Error | null,
    activeStep,
    reset: mutation.reset,
  };
}

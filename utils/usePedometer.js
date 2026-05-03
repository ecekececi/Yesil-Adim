import { Pedometer } from 'expo-sensors';
import { useEffect, useState } from 'react';

export const usePedometer = () => {
  const [steps, setSteps] = useState(0);

  useEffect(() => {
    const subscribe = Pedometer.watchStepCount(result => {
      setSteps(result.steps);
    });
    return () => subscribe && subscribe.remove();
  }, []);

  return { steps };
};
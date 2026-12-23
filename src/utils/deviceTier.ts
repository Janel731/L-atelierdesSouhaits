export interface DeviceTier {
  isMobile: boolean;
  isLowPower: boolean;
}

export function getDeviceTier(): DeviceTier {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { isMobile: false, isLowPower: false };
  }

  const isMobile =
    window.innerWidth < 768 ||
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const isLowPower =
    isMobile ||
    (navigator.hardwareConcurrency ? navigator.hardwareConcurrency <= 4 : false);

  return { isMobile, isLowPower };
}

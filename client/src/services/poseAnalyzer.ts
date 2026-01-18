import { Results, NormalizedLandmark } from "@mediapipe/pose";

export type PoseModel = "upper_body" | "full_body" | "leg_focus";

export interface PoseAnalysisResult {
  score: number;
  feedback: string[];
  details: {
    angleScore: number;
    trajectoryScore: number;
    rhythmScore: number;
    legAngleScore?: number;
  };
  errors: PoseError[];
}

export interface PoseError {
  type: "angle" | "position" | "leg_angle" | "foot_trajectory" | "step_sync";
  joint: string;
  message: string;
  severity: "low" | "medium" | "high";
}

// 关键点索引映射
const LANDMARKS = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
  LEFT_FOOT_INDEX: 31,
  RIGHT_FOOT_INDEX: 32,
};

/**
 * 计算三个点之间的角度
 */
function calculateAngle(
  a: NormalizedLandmark,
  b: NormalizedLandmark,
  c: NormalizedLandmark
): number {
  const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let angle = Math.abs((radians * 180.0) / Math.PI);
  if (angle > 180.0) angle = 360 - angle;
  return angle;
}

/**
 * 分析姿态
 */
export function analyzePose(
  userPose: Results,
  refPose: Results,
  options: { model: PoseModel; includeLegs: boolean }
): PoseAnalysisResult {
  if (!userPose.poseLandmarks || !refPose.poseLandmarks) {
    return {
      score: 0,
      feedback: ["No pose detected"],
      details: { angleScore: 0, trajectoryScore: 0, rhythmScore: 0 },
      errors: [],
    };
  }

  const userLandmarks = userPose.poseLandmarks;
  const refLandmarks = refPose.poseLandmarks;
  const errors: PoseError[] = [];
  let totalScore = 0;
  let angleScore = 0;
  let legAngleScore = 0;

  // 1. 上半身角度分析
  const upperBodyAngles = [
    {
      name: "Left Elbow",
      points: [LANDMARKS.LEFT_SHOULDER, LANDMARKS.LEFT_ELBOW, LANDMARKS.LEFT_WRIST],
    },
    {
      name: "Right Elbow",
      points: [LANDMARKS.RIGHT_SHOULDER, LANDMARKS.RIGHT_ELBOW, LANDMARKS.RIGHT_WRIST],
    },
    {
      name: "Left Shoulder",
      points: [LANDMARKS.LEFT_HIP, LANDMARKS.LEFT_SHOULDER, LANDMARKS.LEFT_ELBOW],
    },
    {
      name: "Right Shoulder",
      points: [LANDMARKS.RIGHT_HIP, LANDMARKS.RIGHT_SHOULDER, LANDMARKS.RIGHT_ELBOW],
    },
  ];

  let upperBodyDiffSum = 0;
  upperBodyAngles.forEach((angleDef) => {
    const userAngle = calculateAngle(
      userLandmarks[angleDef.points[0]],
      userLandmarks[angleDef.points[1]],
      userLandmarks[angleDef.points[2]]
    );
    const refAngle = calculateAngle(
      refLandmarks[angleDef.points[0]],
      refLandmarks[angleDef.points[1]],
      refLandmarks[angleDef.points[2]]
    );

    const diff = Math.abs(userAngle - refAngle);
    upperBodyDiffSum += diff;

    if (diff > 25) {
      errors.push({
        type: "angle",
        joint: angleDef.name,
        message: `Adjust your ${angleDef.name} angle`,
        severity: diff > 45 ? "high" : "medium",
      });
    }
  });

  angleScore = Math.max(0, 100 - upperBodyDiffSum / upperBodyAngles.length);

  // 2. 腿部角度分析 (如果启用)
  if (options.includeLegs) {
    const legAngles = [
      {
        name: "Left Knee",
        points: [LANDMARKS.LEFT_HIP, LANDMARKS.LEFT_KNEE, LANDMARKS.LEFT_ANKLE],
      },
      {
        name: "Right Knee",
        points: [LANDMARKS.RIGHT_HIP, LANDMARKS.RIGHT_KNEE, LANDMARKS.RIGHT_ANKLE],
      },
      {
        name: "Left Hip",
        points: [LANDMARKS.LEFT_SHOULDER, LANDMARKS.LEFT_HIP, LANDMARKS.LEFT_KNEE],
      },
      {
        name: "Right Hip",
        points: [LANDMARKS.RIGHT_SHOULDER, LANDMARKS.RIGHT_HIP, LANDMARKS.RIGHT_KNEE],
      },
    ];

    let legDiffSum = 0;
    legAngles.forEach((angleDef) => {
      const userAngle = calculateAngle(
        userLandmarks[angleDef.points[0]],
        userLandmarks[angleDef.points[1]],
        userLandmarks[angleDef.points[2]]
      );
      const refAngle = calculateAngle(
        refLandmarks[angleDef.points[0]],
        refLandmarks[angleDef.points[1]],
        refLandmarks[angleDef.points[2]]
      );

      const diff = Math.abs(userAngle - refAngle);
      legDiffSum += diff;

      if (diff > 30) {
        errors.push({
          type: "leg_angle",
          joint: angleDef.name,
          message: `Fix your ${angleDef.name} position`,
          severity: diff > 50 ? "high" : "medium",
        });
      }
    });

    legAngleScore = Math.max(0, 100 - legDiffSum / legAngles.length);
  }

  // 3. 计算总分
  if (options.model === "upper_body") {
    totalScore = angleScore;
  } else if (options.model === "leg_focus") {
    totalScore = angleScore * 0.3 + legAngleScore * 0.7;
  } else {
    // full_body
    totalScore = angleScore * 0.5 + legAngleScore * 0.5;
  }

  // 生成反馈
  const feedback: string[] = [];
  if (totalScore > 90) feedback.push("Perfect!");
  else if (totalScore > 80) feedback.push("Great job!");
  else if (totalScore > 60) feedback.push("Good, keep going.");
  else feedback.push("Try to match the pose.");

  if (errors.length > 0) {
    // 取最严重的错误
    const topError = errors.sort((a, b) => (a.severity === "high" ? -1 : 1))[0];
    feedback.push(topError.message);
  }

  return {
    score: Math.round(totalScore),
    feedback,
    details: {
      angleScore: Math.round(angleScore),
      trajectoryScore: 0, // 简化版暂不计算轨迹
      rhythmScore: 0, // 简化版暂不计算节奏
      legAngleScore: options.includeLegs ? Math.round(legAngleScore) : undefined,
    },
    errors,
  };
}

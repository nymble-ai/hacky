// Shared TypeScript interfaces for the 3D monkey avatar system

import type * as THREE from 'three'
import type Matter from 'matter-js'

export type MonkeyExpression =
  | 'normal' | 'happy' | 'excited' | 'thinking' | 'surprised'
  | 'listening' | 'lookLeft' | 'lookRight' | 'lookUp' | 'sleeping'
  | 'dizzy' | 'love' | 'mischief' | 'eating'

export type MonkeyState =
  | 'idle' | 'walking' | 'climbing' | 'hanging' | 'swinging'
  | 'flying' | 'landing' | 'dragged' | 'thrown' | 'throwing'

export interface ExpressionConfig {
  iris: { dx: number; dy: number; spin?: boolean; hearts?: boolean }
  mouth: string
  browL: number
  browR: number
}

export interface MonkeyConfig {
  containerEl: HTMLElement
  screenWidth: number
  screenHeight: number
  onObservationRequest?: () => void
  onBubbleAction?: (action: 'think' | 'build' | 'find', context: string) => void
  onClickThrough?: (passThrough: boolean) => void
  onStateChange?: (newState: MonkeyState, oldState: MonkeyState) => void
  onExpressionChange?: (expr: MonkeyExpression) => void
}

export interface EyeParts {
  group: THREE.Group
  sclera: THREE.Mesh
  iris: THREE.Mesh
  pupil: THREE.Mesh
  highlight: THREE.Mesh
}

export interface LimbParts {
  group: THREE.Group
  upper: THREE.Mesh
  lower: THREE.Mesh
  hand?: THREE.Mesh
  foot?: THREE.Mesh
}

export interface MonkeyParts {
  torso: THREE.Group
  head: THREE.Group
  skull: THREE.Mesh
  face: THREE.Mesh
  earL: THREE.Group
  earR: THREE.Group
  eyeL: EyeParts
  eyeR: EyeParts
  nose: THREE.Mesh
  browL: THREE.Mesh
  browR: THREE.Mesh
  armL: LimbParts
  armR: LimbParts
  legL: LimbParts
  legR: LimbParts
  banana: THREE.Group
}

export interface VerletPoint {
  x: number
  y: number
  prevX: number
  prevY: number
  pinned: boolean
}

export interface VelocitySample {
  dx: number
  dy: number
  t: number
}

export interface RagdollBodies {
  torso: Matter.Body
  head: Matter.Body
  upperArmL: Matter.Body
  upperArmR: Matter.Body
  lowerArmL: Matter.Body
  lowerArmR: Matter.Body
  upperLegL: Matter.Body
  upperLegR: Matter.Body
  lowerLegL: Matter.Body
  lowerLegR: Matter.Body
}

export interface Point2D {
  x: number
  y: number
}

export interface VineLeafData {
  mesh: THREE.Mesh
  t: number
  rotOffset: number
  side: number
  scale: number
  swayPhase: number
}

export interface VineBerryData {
  mesh: THREE.Mesh
  t: number
  offsetX: number
  offsetY: number
}

export interface VineTendrilData {
  mesh: THREE.Mesh
  t: number
  side: number
}

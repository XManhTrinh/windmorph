export {
  useM3Interaction,
  type M3InteractionDataAttributes,
  type M3InteractionOptions,
  type M3InteractionResult,
  type M3InteractionState,
} from './primitives/use-m3-interaction';
export {
  Surface,
  surfaceStyles,
  type SurfaceProps,
  type SurfaceVariants,
} from './primitives/Surface';
export { Overlay, type OverlayProps } from './primitives/Overlay';
export { PopupContainer, type PopupContainerProps } from './primitives/PopupContainer';
export { useNestedOverlayState } from './utils/overlay-nest';
export { useModalOpen, useOpenPopupBoxes } from './utils/open-surfaces';
export { useOpenSurface, type OpenSurfaceKind } from './utils/open-surface-store';
export { useCloseOnBack, type CloseOnBackOptions } from './utils/close-on-back';
export { closeOnBackEnabled } from './utils/closed-by';
export { TouchTarget, type TouchTargetProps } from './primitives/TouchTarget';
export {
  ButtonBase,
  type ButtonBaseActionProps,
  type ButtonBaseDivActionProps,
  type ButtonBaseLinkProps,
  type ButtonBasePendingProps,
  type ButtonBaseSoftDisabledProps,
  type ButtonBaseProps,
  type ButtonBaseRenderProps,
  type ButtonBaseRenderState,
  type ButtonBaseToggleProps,
} from './primitives/ButtonBase';
export {
  LinkElement,
  useLinkElement,
  type LinkElementOptions,
  type LinkElementProps,
  type ResolvedLink,
} from './primitives/link-element';
export { isLinkProps, linkRel } from './utils/link-props';
export {
  CharacterCounter,
  ErrorText,
  FieldErrorIcon,
  FieldLabel,
  SupportingText,
  type CharacterCounterProps,
  type ErrorTextProps,
  type FieldErrorIconProps,
  type FieldLabelProps,
  type SupportingTextProps,
} from './primitives/Field';
export { getM3Spring } from './motion/get-m3-spring';
export { useM3Spring } from './motion/use-m3-spring';
export { useM3SpringValue, type M3SpringValueOptions } from './motion/use-m3-spring-value';
export { resample } from './motion/resample';
export { useM3SpringValues, type M3SpringValuesOptions } from './motion/use-m3-spring-values';
export { staggerDelays, type StaggerDelaysOptions } from './motion/stagger-delays';
export { useEntrance, type EntranceOptions, type EntranceResult } from './motion/use-entrance';
export { AnimatedNumber, type AnimatedNumberProps } from './primitives/AnimatedNumber';
export {
  springProgressWithVelocity,
  springWithVelocityToLinearEasing,
} from './tokens/spring-velocity';
export {
  SelectionControl,
  type SelectionControlClassNames,
  type SelectionControlProps,
} from './primitives/SelectionControl';
export {
  selectionControlStyles,
  type ControlPlacement,
} from './primitives/selection-control-styles';
export {
  TriggerContext,
  useTriggerProps,
  type TriggerContextValue,
} from './primitives/TriggerContext';
export { formatClock, formatDurationWords } from './primitives/format-duration';
export {
  useReorder,
  type ReorderMove,
  type ReorderOptions,
  type ReorderResult,
  type ReorderWhere,
} from './primitives/use-reorder';
export { usePresence } from './primitives/use-presence';
export { useKeyboardInset } from './components/sheet/use-keyboard-inset';
export { useRevealEntering } from './components/menu/use-reveal-entering';
export { usePageHeight, type PageHeight } from './components/menu/use-page-height';
export { toAriaPlacement } from './utils/placement';
export { closedByOverlayOptions } from './utils/closed-by';
export { DomDirectionLocale, type DomDirectionLocaleProps } from './primitives/DomDirectionLocale';
export { localeWithDirection } from './primitives/locale-with-direction';
export {
  getMorph,
  morphPathAt,
  type M3MorphOptions,
  type MorphShape,
} from './primitives/morph-path';
export { useM3Morph } from './primitives/use-m3-morph';

export {
  useKeepPressedInPlace,
  type KeepPressedInPlaceResult,
} from './utils/keep-pressed-in-place';
export { useNearestReveal } from './utils/nearest-reveal';
export { useScrollKeys, type ScrollKeysResult } from './utils/use-scroll-keys';
export {
  useScrollRestoration,
  type ScrollRestorationOptions,
} from './utils/use-scroll-restoration';
export { useLabels, type LabelsKey, type LabelsOf } from './components/labels/use-labels';
export {
  useSliderTouchTrack,
  type SliderTouchTrackOptions,
} from './components/slider/use-slider-touch-track';
export {
  sliderArrowRaises,
  sliderThumbInputProps,
  type SliderThumbInputOptions,
} from './components/slider/slider-thumb-input';
export { mergeDataTokens } from './utils/merge-data-tokens';
export { splitDataAttributes } from './utils/split-data-attributes';
export {
  pickDescriptionAria,
  pickWidgetAria,
  splitRootProps,
  type DescriptionAria,
  type RootDOMProps,
  type SplitRootProps,
  type SplitRootPropsOptions,
  type WidgetAria,
  type WrapperRootDOMProps,
} from './utils/root-props';
export { ThemeScopeContext } from './theme/context';
export { generateSchemeColors } from './theme/scheme';
export { themeSelector } from './theme/css';

// Shape library (port of androidx.graphics.shapes + Compose MaterialShapes)
export { CornerRounding } from './shapes/corner-rounding';
export { Cubic } from './shapes/cubic';
export { MaterialShapes } from './shapes/material-shapes';
export { materialShapeMask } from './shapes/mask';
export type { MaterialShapePath } from './shapes/shape-path';
// Precomputed outlines of the 35 shapes (generated by scripts/generate.ts): one constant per
// shape, so an app pays only for the outlines it imports.
export * from './shapes/generated/material-shape-paths';
export { materialShapePaths } from './shapes/generated/material-shape-path-record';
export { Morph } from './shapes/morph';
export {
  cubicsToPath,
  morphToPath,
  polygonToPath,
  type MorphPathOptions,
  type PathOptions,
} from './shapes/path';
export type { PointTransformer } from './shapes/point';
export { RoundedPolygon } from './shapes/rounded-polygon';
export { circle, pill, pillStar, rectangle, star } from './shapes/shapes';

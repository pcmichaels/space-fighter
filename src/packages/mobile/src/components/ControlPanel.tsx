import type { InputIntent } from "@space-fighter/core";
/* eslint-disable @typescript-eslint/no-deprecated -- MutableRefObject is the correct type for useRef + field mutation */
import { type MutableRefObject, type ReactElement } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export interface ControlPanelProps {
  readonly intentRef: MutableRefObject<InputIntent>;
  readonly compact: boolean;
  readonly onPause: () => void;
}

export function ControlPanel({ intentRef, compact, onPause }: ControlPanelProps): ReactElement {
  const set = (patch: Partial<InputIntent>): void => {
    Object.assign(intentRef.current, patch);
  };

  const baseSize = compact ? 44 : 52;
  const fontSize = compact ? 12 : 14;

  return (
    <View style={styles.wrap} accessibilityRole="toolbar" accessibilityLabel="Ship controls">
      <View style={styles.row}>
        <Pressable
          style={({ pressed }) => [styles.btn, { width: baseSize, height: baseSize }, pressed && styles.pressed]}
          accessibilityLabel="Rotate left"
          onPressIn={() => {
            set({ rotateLeft: true });
          }}
          onPressOut={() => {
            set({ rotateLeft: false });
          }}
        >
          <Text style={[styles.btnText, { fontSize }]}>◀</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.btn, { width: baseSize, height: baseSize }, pressed && styles.pressed]}
          accessibilityLabel="Thrust"
          onPressIn={() => {
            set({ thrust: true });
          }}
          onPressOut={() => {
            set({ thrust: false });
          }}
        >
          <Text style={[styles.btnText, { fontSize }]}>▲</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.btn, { width: baseSize, height: baseSize }, pressed && styles.pressed]}
          accessibilityLabel="Rotate right"
          onPressIn={() => {
            set({ rotateRight: true });
          }}
          onPressOut={() => {
            set({ rotateRight: false });
          }}
        >
          <Text style={[styles.btnText, { fontSize }]}>▶</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.btn, styles.fireBtn, { width: baseSize, height: baseSize }, pressed && styles.pressed]}
          accessibilityLabel="Fire"
          onPressIn={() => {
            set({ fire: true });
          }}
          onPressOut={() => {
            set({ fire: false });
          }}
        >
          <Text style={[styles.btnText, { fontSize }]}>◆</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.btn, styles.pauseBtn, { minWidth: baseSize, height: baseSize, paddingHorizontal: 8 }, pressed && styles.pressed]}
          accessibilityLabel="Pause"
          onPress={() => {
            onPause();
          }}
        >
          <Text style={[styles.btnText, { fontSize }]}>II</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingVertical: 6,
    paddingHorizontal: 8,
    backgroundColor: "rgba(2, 8, 22, 0.92)",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(120, 180, 255, 0.25)",
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btn: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "rgba(30, 58, 90, 0.85)",
    borderWidth: 1,
    borderColor: "rgba(120, 180, 255, 0.35)",
  },
  fireBtn: {
    backgroundColor: "rgba(2, 132, 199, 0.35)",
  },
  pauseBtn: {
    backgroundColor: "rgba(55, 65, 80, 0.9)",
  },
  pressed: {
    opacity: 0.85,
  },
  btnText: {
    color: "#e0f2fe",
    fontWeight: "700",
  },
});

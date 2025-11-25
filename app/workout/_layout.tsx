import { Stack } from 'expo-router';

export default function WorkoutLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen
        name="[sessionId]"
        options={{
          headerShown: false,
          presentation: 'card',
        }}
      />
      <Stack.Screen
        name="select-template"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="select-mode"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="sequential"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="list"
        options={{
          headerShown: false,
        }}
      />
    </Stack>
  );
}

import * as Notifications from "expo-notifications";
import { Audio } from "expo-av";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldSetBadge: false,
  }),
});

export async function requestPermissions() {
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== "granted") {
    alert("Permission not granted for notifications!");
  }
}

export async function triggerFatigueAlert() {
  // Show notification
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "⚠️ Fatigue Detected!",
      body: "Your muscle is getting tired. Take a break.",
      sound: true,
    },
    trigger: null,
  });

  // Play alarm sound
  const { sound } = await Audio.Sound.createAsync(
    require("../assets/alarm.mp3")
  );
  await sound.playAsync();
}

import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.drozzbuilds.habittracker',
  appName: 'Habit Tracker',
  webDir: 'dist',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_habit',
      iconColor: '#5B3DF5',
    },
  },
};

export default config;

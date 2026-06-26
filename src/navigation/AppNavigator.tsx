// ─────────────────────────────────────────────
// App Navigator — Stack navigation setup
// ─────────────────────────────────────────────
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { Colors } from '../constants/theme';

import Screen1_ShotIntention from '../screens/Screen1_ShotIntention';
import Screen2_PreShotRoutine from '../screens/Screen2_PreShotRoutine';
import Screen3_DuringShot from '../screens/Screen3_DuringShot';
import Screen4_ShotOutcome from '../screens/Screen4_ShotOutcome';
import SessionHistoryScreen from '../screens/SessionHistoryScreen';
import ProfileScreen from '../screens/ProfileScreen';
import CoachProfileScreen from '../screens/CoachProfileScreen';
import StudentProfileScreen from '../screens/StudentProfileScreen';
import AddStudentScreen from '../screens/AddStudentScreen';
import SessionDetailScreen from '../screens/SessionDetailScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator: React.FC = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Screen1"
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: Colors.background },
          gestureEnabled: false, // prevent accidental back swipe losing data
        }}
      >
        <Stack.Screen name="Profile" component={ProfileScreen} />
        <Stack.Screen name="Screen1" component={Screen1_ShotIntention} />
        <Stack.Screen name="Screen2" component={Screen2_PreShotRoutine} />
        <Stack.Screen name="Screen3" component={Screen3_DuringShot} />
        <Stack.Screen name="Screen4" component={Screen4_ShotOutcome} />
        <Stack.Screen name="CoachProfile" component={CoachProfileScreen} />
        <Stack.Screen name="StudentProfile" component={StudentProfileScreen} />
        <Stack.Screen name="AddStudent" component={AddStudentScreen} />
        <Stack.Screen
          name="History"
          component={SessionHistoryScreen}
          options={{ animation: 'slide_from_left' }}
        />
        <Stack.Screen name="SessionDetail" component={SessionDetailScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;

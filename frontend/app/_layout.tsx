import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { View, StatusBar, Alert, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useFocusEffect, useRouter, useSegments } from 'expo-router';

// Configure notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const CustomTabBar = ({ activeTab, primaryColor, onTabPress }: any) => {
  const tabs = [
    { key: 'index', title: 'Eventos', icon: 'event' },
    { key: 'calendar', title: 'Calendario', icon: 'calendar-today' },
    { key: 'create', title: 'Crear', icon: 'add-circle' },
    { key: 'settings', title: 'Ajustes', icon: 'settings' },
  ];

  return (
    <View style={[styles.customTabBar, { backgroundColor: primaryColor }]}>
      {tabs.map((tab) => (
        <TouchableOpacity
          key={tab.key}
          style={styles.tabButton}
          onPress={() => onTabPress(tab.key)}
        >
          <MaterialIcons
            name={tab.icon as any}
            size={20}
            color={activeTab === tab.key ? '#FFFFFF' : '#FFFFFF80'}
          />
          <Text style={[
            styles.tabLabel,
            { color: activeTab === tab.key ? '#FFFFFF' : '#FFFFFF80' }
          ]}>
            {tab.title}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

export default function RootLayout() {
  const [primaryColor, setPrimaryColor] = useState('#007AFF');
  const router = useRouter();
  const segments = useSegments();
  
  // Get current active tab from segments
  const activeTab = segments[0] || 'index';

  useEffect(() => {
    loadTheme();
    registerForPushNotifications();
  }, []);

  const loadTheme = async () => {
    try {
      const savedColor = await AsyncStorage.getItem('primaryColor');
      if (savedColor) {
        setPrimaryColor(savedColor);
      }
    } catch (error) {
      console.log('Error loading theme:', error);
    }
  };

  const registerForPushNotifications = async () => {
    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      
      if (finalStatus !== 'granted') {
        Alert.alert(
          'Permisos de Notificaciones',
          'Para recibir recordatorios de tus eventos, necesitas activar las notificaciones.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.log('Error requesting notification permissions:', error);
    }
  };

  const handleTabPress = (tabKey: string) => {
    if (tabKey === 'index') {
      router.push('/');
    } else {
      router.push(`/${tabKey}`);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" backgroundColor={primaryColor} />
      
      {/* Custom Tab Bar at Top */}
      <CustomTabBar 
        activeTab={activeTab} 
        primaryColor={primaryColor} 
        onTabPress={handleTabPress} 
      />
      
      {/* Stack Navigator */}
      <Stack
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="calendar" />
        <Stack.Screen name="create" />
        <Stack.Screen name="settings" />
      </Stack>
    </View>
  );
}

const styles = StyleSheet.create({
  customTabBar: {
    flexDirection: 'row',
    paddingTop: 50,
    paddingBottom: 12,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
});
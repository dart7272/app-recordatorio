import React, { useEffect, useState } from 'react';
import { Tabs } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { View, StatusBar, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

// Configure notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function TabLayout() {
  const [primaryColor, setPrimaryColor] = useState('#007AFF');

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

  return (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" backgroundColor={primaryColor} />
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: '#FFFFFF',
          tabBarInactiveTintColor: '#FFFFFF80',
          tabBarStyle: {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            backgroundColor: primaryColor,
            borderBottomWidth: 1,
            borderBottomColor: '#FFFFFF20',
            height: 70,
            paddingBottom: 8,
            paddingTop: 20,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 3,
            elevation: 3,
            zIndex: 1000,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '600',
            textTransform: 'none',
          },
          tabBarIconStyle: {
            marginBottom: 2,
          },
          headerShown: false,
          sceneContainerStyle: {
            paddingTop: 70, // Add padding to avoid content being hidden behind tabs
          }
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Mis Eventos',
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons name="event" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="calendar"
          options={{
            title: 'Calendario',
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons name="calendar-today" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="create"
          options={{
            title: 'Crear Evento',
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons name="add-circle" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Configuración',
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons name="settings" size={size} color={color} />
            ),
          }}
        />
      </Tabs>
    </View>
  );
}
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Switch,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const COLORS = [
  { name: 'Azul', color: '#007AFF' },
  { name: 'Verde', color: '#34C759' },
  { name: 'Naranja', color: '#FF9500' },
  { name: 'Rojo', color: '#FF3B30' },
  { name: 'Púrpura', color: '#AF52DE' },
  { name: 'Rosa', color: '#FF2D92' },
  { name: 'Índigo', color: '#5856D6' },
  { name: 'Turquesa', color: '#5AC8FA' },
];

export default function SettingsScreen() {
  const [primaryColor, setPrimaryColor] = useState('#007AFF');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const savedColor = await AsyncStorage.getItem('primaryColor');
      const savedNotifications = await AsyncStorage.getItem('notificationsEnabled');
      const savedViewMode = await AsyncStorage.getItem('viewMode');

      if (savedColor) {
        setPrimaryColor(savedColor);
      }
      if (savedNotifications !== null) {
        setNotificationsEnabled(JSON.parse(savedNotifications));
      }
      if (savedViewMode) {
        setViewMode(savedViewMode as 'list' | 'calendar');
      }
    } catch (error) {
      console.log('Error loading settings:', error);
    }
  };

  const saveColor = async (color: string) => {
    try {
      await AsyncStorage.setItem('primaryColor', color);
      setPrimaryColor(color);
      Alert.alert('Éxito', 'Color guardado. Reinicia la aplicación para ver todos los cambios.');
    } catch (error) {
      Alert.alert('Error', 'No se pudo guardar el color');
    }
  };

  const toggleNotifications = async (enabled: boolean) => {
    try {
      if (enabled) {
        const { status } = await Notifications.requestPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(
            'Permisos Requeridos',
            'Para habilitar las notificaciones, debes permitir los permisos en la configuración del dispositivo.',
          );
          return;
        }
      }
      
      await AsyncStorage.setItem('notificationsEnabled', JSON.stringify(enabled));
      setNotificationsEnabled(enabled);
    } catch (error) {
      Alert.alert('Error', 'No se pudo cambiar la configuración de notificaciones');
    }
  };

  const setDefaultViewMode = async (mode: 'list' | 'calendar') => {
    try {
      await AsyncStorage.setItem('viewMode', mode);
      setViewMode(mode);
    } catch (error) {
      Alert.alert('Error', 'No se pudo guardar la preferencia de vista');
    }
  };

  const clearAllData = () => {
    Alert.alert(
      'Eliminar Todos los Datos',
      '¿Estás seguro? Esta acción eliminará todos tus eventos y configuraciones.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar Todo',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.clear();
              await Notifications.cancelAllScheduledNotificationsAsync();
              Alert.alert('Éxito', 'Todos los datos han sido eliminados.');
              // Reset to defaults
              setPrimaryColor('#007AFF');
              setNotificationsEnabled(true);
              setViewMode('list');
            } catch (error) {
              Alert.alert('Error', 'No se pudieron eliminar todos los datos');
            }
          },
        },
      ]
    );
  };

  const cancelAllNotifications = async () => {
    Alert.alert(
      'Cancelar Notificaciones',
      '¿Quieres cancelar todas las notificaciones programadas?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            try {
              await Notifications.cancelAllScheduledNotificationsAsync();
              Alert.alert('Éxito', 'Todas las notificaciones han sido canceladas.');
            } catch (error) {
              Alert.alert('Error', 'No se pudieron cancelar las notificaciones');
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Personalización</Text>
        
        <View style={styles.settingItem}>
          <Text style={styles.settingLabel}>Color Principal</Text>
          <View style={styles.colorGrid}>
            {COLORS.map((colorItem) => (
              <TouchableOpacity
                key={colorItem.color}
                style={[
                  styles.colorButton,
                  { backgroundColor: colorItem.color },
                  primaryColor === colorItem.color && styles.selectedColor,
                ]}
                onPress={() => saveColor(colorItem.color)}
              >
                {primaryColor === colorItem.color && (
                  <MaterialIcons name="check" size={20} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Vista Predeterminada</Text>
        
        <TouchableOpacity
          style={[styles.viewModeButton, viewMode === 'list' && { backgroundColor: primaryColor }]}
          onPress={() => setDefaultViewMode('list')}
        >
          <MaterialIcons 
            name="list" 
            size={20} 
            color={viewMode === 'list' ? '#FFFFFF' : primaryColor} 
          />
          <Text style={[
            styles.viewModeText,
            viewMode === 'list' && styles.viewModeTextSelected
          ]}>
            Lista de Eventos
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.viewModeButton, viewMode === 'calendar' && { backgroundColor: primaryColor }]}
          onPress={() => setDefaultViewMode('calendar')}
        >
          <MaterialIcons 
            name="calendar-today" 
            size={20} 
            color={viewMode === 'calendar' ? '#FFFFFF' : primaryColor} 
          />
          <Text style={[
            styles.viewModeText,
            viewMode === 'calendar' && styles.viewModeTextSelected
          ]}>
            Vista de Calendario
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notificaciones</Text>
        
        <View style={styles.switchItem}>
          <View>
            <Text style={styles.settingLabel}>Recordatorios Activos</Text>
            <Text style={styles.settingSubtitle}>
              Recibe notificaciones cada 30 minutos el día del evento
            </Text>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={toggleNotifications}
            trackColor={{ false: '#C7C7CC', true: primaryColor }}
            thumbColor="#FFFFFF"
          />
        </View>

        <TouchableOpacity style={styles.actionButton} onPress={cancelAllNotifications}>
          <MaterialIcons name="notifications-off" size={20} color="#FF9500" />
          <Text style={[styles.actionButtonText, { color: '#FF9500' }]}>
            Cancelar Todas las Notificaciones
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Datos</Text>
        
        <TouchableOpacity style={styles.actionButton} onPress={clearAllData}>
          <MaterialIcons name="delete-forever" size={20} color="#FF3B30" />
          <Text style={[styles.actionButtonText, { color: '#FF3B30' }]}>
            Eliminar Todos los Datos
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.infoSection}>
        <Text style={styles.infoTitle}>Acerca de la App</Text>
        <Text style={styles.infoText}>
          Aplicación de eventos con notificaciones automáticas cada 30 minutos el día del evento.
        </Text>
        <Text style={styles.infoText}>
          Versión 1.0.0
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  section: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 16,
  },
  settingItem: {
    marginBottom: 16,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 12,
  },
  settingSubtitle: {
    fontSize: 14,
    color: '#8E8E93',
    marginTop: 4,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  colorButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  selectedColor: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  viewModeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E5E7',
  },
  viewModeText: {
    fontSize: 16,
    marginLeft: 12,
    color: '#000',
  },
  viewModeTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  switchItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#F8F9FA',
    marginTop: 8,
  },
  actionButtonText: {
    fontSize: 16,
    marginLeft: 8,
    fontWeight: '500',
  },
  infoSection: {
    margin: 16,
    padding: 16,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#8E8E93',
    marginBottom: 4,
  },
});
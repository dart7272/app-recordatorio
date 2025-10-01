import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function CreateEventScreen() {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [primaryColor, setPrimaryColor] = useState('#007AFF');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  useEffect(() => {
    loadTheme();
    // Set default date to today
    const today = new Date();
    setDate(format(today, 'yyyy-MM-dd'));
    setTime(format(today, 'HH:mm'));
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

  const validateForm = () => {
    if (!title.trim()) {
      Alert.alert('Error', 'El título es requerido');
      return false;
    }
    if (!date) {
      Alert.alert('Error', 'La fecha es requerida');
      return false;
    }
    if (!time) {
      Alert.alert('Error', 'La hora es requerida');
      return false;
    }
    return true;
  };

  const scheduleNotifications = async (eventId: string, eventTitle: string, eventDate: string, eventTime: string) => {
    try {
      const eventDateTime = new Date(`${eventDate}T${eventTime}:00`);
      const eventDay = new Date(eventDate);
      eventDay.setHours(0, 0, 0, 0);
      
      const now = new Date();
      
      // Schedule notifications every 30 minutes on the event day
      for (let i = 0; i < 48; i++) { // 24 hours * 2 (every 30 minutes)
        const notificationTime = new Date(eventDay);
        notificationTime.setMinutes(i * 30);
        
        // Only schedule if notification time is in the future
        if (notificationTime > now && notificationTime <= eventDateTime) {
          const timeUntilEvent = eventDateTime.getTime() - notificationTime.getTime();
          const hoursUntil = Math.floor(timeUntilEvent / (1000 * 60 * 60));
          const minutesUntil = Math.floor((timeUntilEvent % (1000 * 60 * 60)) / (1000 * 60));
          
          let timeText = '';
          if (hoursUntil > 0) {
            timeText = `${hoursUntil}h ${minutesUntil}m`;
          } else {
            timeText = `${minutesUntil}m`;
          }
          
          await Notifications.scheduleNotificationAsync({
            content: {
              title: `📅 ${eventTitle}`,
              body: `Faltan ${timeText} para tu evento`,
              sound: true,
            },
            trigger: {
              date: notificationTime,
            },
          });
        }
      }
      
      console.log(`Notifications scheduled for event: ${eventTitle}`);
    } catch (error) {
      console.log('Error scheduling notifications:', error);
    }
  };

  const createEvent = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const eventData = {
        title: title.trim(),
        date,
        time,
        description: description.trim() || null,
      };

      const response = await fetch(`${BACKEND_URL}/api/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(eventData),
      });

      if (response.ok) {
        const newEvent = await response.json();
        
        // Schedule notifications for the new event
        await scheduleNotifications(newEvent.id, newEvent.title, newEvent.date, newEvent.time);
        
        Alert.alert(
          'Éxito',
          'Evento creado exitosamente. Recibirás recordatorios cada 30 minutos el día del evento.',
          [
            {
              text: 'OK',
              onPress: () => {
                // Clear form
                setTitle('');
                setDescription('');
                const today = new Date();
                setDate(format(today, 'yyyy-MM-dd'));
                setTime(format(today, 'HH:mm'));
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', 'No se pudo crear el evento');
      }
    } catch (error) {
      console.log('Error creating event:', error);
      Alert.alert('Error', 'Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const formatDateForDisplay = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return format(date, "EEEE, d 'de' MMMM 'de' yyyy", { locale: es });
  };

  const handleDateChange = (selectedDate: string) => {
    setDate(selectedDate);
  };

  const handleTimeChange = (selectedTime: string) => {
    setTime(selectedTime);
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Título del Evento *</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="Ej: Reunión importante"
              placeholderTextColor="#8E8E93"
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>Fecha *</Text>
              <TouchableOpacity style={styles.dateTimeInput}>
                <TextInput
                  style={styles.dateTimeInputText}
                  value={date}
                  onChangeText={handleDateChange}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#8E8E93"
                />
                <MaterialIcons name="date-range" size={20} color={primaryColor} />
              </TouchableOpacity>
              {date && (
                <Text style={styles.datePreview}>
                  {formatDateForDisplay(date)}
                </Text>
              )}
            </View>

            <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>Hora *</Text>
              <TouchableOpacity style={styles.dateTimeInput}>
                <TextInput
                  style={styles.dateTimeInputText}
                  value={time}
                  onChangeText={handleTimeChange}
                  placeholder="HH:MM"
                  placeholderTextColor="#8E8E93"
                />
                <MaterialIcons name="access-time" size={20} color={primaryColor} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Descripción (Opcional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder="Agrega detalles adicionales..."
              placeholderTextColor="#8E8E93"
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.notificationInfo}>
            <MaterialIcons name="notifications" size={20} color={primaryColor} />
            <Text style={styles.notificationText}>
              Recibirás recordatorios cada 30 minutos el día del evento
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.createButton, { backgroundColor: primaryColor }, loading && styles.buttonDisabled]}
          onPress={createEvent}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <MaterialIcons name="add" size={20} color="#FFFFFF" />
              <Text style={styles.createButtonText}>Crear Evento</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100, // Space for button
  },
  form: {
    padding: 16,
  },
  inputGroup: {
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    color: '#000',
  },
  textArea: {
    minHeight: 80,
  },
  dateTimeInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E5E7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateTimeInputText: {
    fontSize: 16,
    color: '#000',
    flex: 1,
  },
  datePreview: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 4,
    fontStyle: 'italic',
  },
  notificationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
  },
  notificationText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
    flex: 1,
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#F8F9FA',
    padding: 16,
    paddingBottom: 32,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
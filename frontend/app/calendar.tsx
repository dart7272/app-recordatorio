import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { Calendar } from 'react-native-calendars';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import Constants from 'expo-constants';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export default function CalendarScreen() {
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#007AFF');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadTheme();
    fetchEvents();
    // Set today as default selected date
    const today = format(new Date(), 'yyyy-MM-dd');
    setSelectedDate(today);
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

  const fetchEvents = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/events`);
      if (response.ok) {
        const data = await response.json();
        setEvents(data);
      } else {
        Alert.alert('Error', 'No se pudieron cargar los eventos');
      }
    } catch (error) {
      console.log('Error fetching events:', error);
      Alert.alert('Error', 'Error de conexión');
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchEvents();
    setRefreshing(false);
  }, []);

  const deleteEvent = async (eventId: string) => {
    Alert.alert(
      'Eliminar Evento',
      '¿Estás seguro de que quieres eliminar este evento?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(`${BACKEND_URL}/api/events/${eventId}`, {
                method: 'DELETE',
              });
              if (response.ok) {
                setEvents(events.filter(event => event.id !== eventId));
              } else {
                Alert.alert('Error', 'No se pudo eliminar el evento');
              }
            } catch (error) {
              Alert.alert('Error', 'Error de conexión');
            }
          },
        },
      ]
    );
  };

  // Create marked dates object for calendar
  const getMarkedDates = () => {
    const marked: any = {};
    
    events.forEach(event => {
      if (marked[event.date]) {
        marked[event.date].dots.push({ color: primaryColor });
      } else {
        marked[event.date] = {
          dots: [{ color: primaryColor }],
          marked: true,
        };
      }
    });

    // Add selected date
    if (selectedDate) {
      if (marked[selectedDate]) {
        marked[selectedDate].selected = true;
        marked[selectedDate].selectedColor = primaryColor;
      } else {
        marked[selectedDate] = {
          selected: true,
          selectedColor: primaryColor,
        };
      }
    }

    return marked;
  };

  // Get events for selected date
  const getEventsForDate = (date: string) => {
    return events.filter(event => event.date === date);
  };

  const formatDateHeader = (dateString: string) => {
    if (!dateString) return '';
    const date = parseISO(dateString);
    return format(date, "EEEE, d 'de' MMMM", { locale: es });
  };

  const selectedEvents = getEventsForDate(selectedDate);

  return (
    <View style={styles.container}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={primaryColor} />}
      >
        <View style={styles.calendarContainer}>
          <Calendar
            onDayPress={(day) => setSelectedDate(day.dateString)}
            markedDates={getMarkedDates()}
            markingType="multi-dot"
            theme={{
              backgroundColor: '#ffffff',
              calendarBackground: '#ffffff',
              textSectionTitleColor: '#b6c1cd',
              selectedDayBackgroundColor: primaryColor,
              selectedDayTextColor: '#ffffff',
              todayTextColor: primaryColor,
              dayTextColor: '#2d4150',
              textDisabledColor: '#d9e1e8',
              dotColor: primaryColor,
              selectedDotColor: '#ffffff',
              arrowColor: primaryColor,
              disabledArrowColor: '#d9e1e8',
              monthTextColor: primaryColor,
              indicatorColor: primaryColor,
              textDayFontWeight: '600',
              textMonthFontWeight: 'bold',
              textDayHeaderFontWeight: '600',
              textDayFontSize: 16,
              textMonthFontSize: 18,
              textDayHeaderFontSize: 14,
            }}
          />
        </View>

        <View style={styles.eventsContainer}>
          <Text style={[styles.dateHeader, { color: primaryColor }]}>
            {formatDateHeader(selectedDate)}
          </Text>

          {selectedEvents.length === 0 ? (
            <View style={styles.noEventsContainer}>
              <MaterialIcons name="event-note" size={48} color="#C7C7CC" />
              <Text style={styles.noEventsText}>No hay eventos para este día</Text>
            </View>
          ) : (
            <View style={styles.eventsList}>
              {selectedEvents.map((event) => (
                <View key={event.id} style={[styles.eventCard, { borderLeftColor: primaryColor }]}>
                  <View style={styles.eventHeader}>
                    <View style={styles.eventInfo}>
                      <Text style={styles.eventTitle}>{event.title}</Text>
                      <View style={styles.eventTimeContainer}>
                        <MaterialIcons name="access-time" size={16} color="#666" />
                        <Text style={styles.eventTime}>{event.time}</Text>
                      </View>
                      {event.description && (
                        <Text style={styles.eventDescription} numberOfLines={2}>
                          {event.description}
                        </Text>
                      )}
                    </View>
                    <TouchableOpacity
                      onPress={() => deleteEvent(event.id)}
                      style={styles.deleteButton}
                    >
                      <MaterialIcons name="delete" size={20} color="#FF3B30" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  calendarContainer: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  eventsContainer: {
    padding: 16,
  },
  dateHeader: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    textTransform: 'capitalize',
  },
  noEventsContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  noEventsText: {
    fontSize: 16,
    color: '#8E8E93',
    marginTop: 12,
  },
  eventsList: {
    gap: 12,
  },
  eventCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  eventInfo: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 8,
  },
  eventTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  eventTime: {
    fontSize: 16,
    color: '#666',
    marginLeft: 4,
  },
  eventDescription: {
    fontSize: 14,
    color: '#8E8E93',
    lineHeight: 18,
  },
  deleteButton: {
    padding: 8,
  },
});
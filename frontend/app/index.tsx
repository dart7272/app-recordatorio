import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { format, parseISO, isToday, isTomorrow, isYesterday, addDays } from 'date-fns';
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

export default function EventListScreen() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [primaryColor, setPrimaryColor] = useState('#007AFF');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');

  useEffect(() => {
    loadTheme();
    loadViewMode();
    fetchEvents();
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

  const loadViewMode = async () => {
    try {
      const savedViewMode = await AsyncStorage.getItem('viewMode');
      if (savedViewMode) {
        setViewMode(savedViewMode as 'list' | 'calendar');
      }
    } catch (error) {
      console.log('Error loading view mode:', error);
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
    } finally {
      setLoading(false);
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

  const getDateLabel = (dateString: string) => {
    const date = parseISO(dateString);
    const today = new Date();

    if (isToday(date)) {
      return 'Hoy';
    } else if (isTomorrow(date)) {
      return 'Mañana';
    } else if (isYesterday(date)) {
      return 'Ayer';
    } else {
      return format(date, 'EEEE, d MMMM', { locale: es });
    }
  };

  const renderEvent = ({ item }: { item: Event }) => {
    const eventDateTime = parseISO(`${item.date}T${item.time}:00`);
    const isUpcoming = eventDateTime > new Date();

    return (
      <View style={[styles.eventCard, { borderLeftColor: primaryColor }]}>
        <View style={styles.eventHeader}>
          <View style={styles.eventInfo}>
            <Text style={styles.eventTitle}>{item.title}</Text>
            <View style={styles.eventDetails}>
              <MaterialIcons name="access-time" size={16} color="#666" />
              <Text style={styles.eventTime}>
                {item.time} - {getDateLabel(item.date)}
              </Text>
            </View>
            {item.description && (
              <Text style={styles.eventDescription} numberOfLines={2}>
                {item.description}
              </Text>
            )}
          </View>
          <TouchableOpacity
            onPress={() => deleteEvent(item.id)}
            style={styles.deleteButton}
          >
            <MaterialIcons name="delete" size={20} color="#FF3B30" />
          </TouchableOpacity>
        </View>
        {isUpcoming && (
          <View style={[styles.upcomingBadge, { backgroundColor: primaryColor }]}>
            <Text style={styles.upcomingText}>Próximo</Text>
          </View>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={primaryColor} />
        <Text style={styles.loadingText}>Cargando eventos...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {events.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialIcons name="event" size={80} color="#C7C7CC" />
          <Text style={styles.emptyTitle}>No tienes eventos</Text>
          <Text style={styles.emptySubtitle}>
            Crea tu primer evento usando el botón de abajo
          </Text>
        </View>
      ) : (
        <FlatList
          data={events}
          keyExtractor={(item) => item.id}
          renderItem={renderEvent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={primaryColor} />
          }
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  listContainer: {
    padding: 16,
  },
  eventCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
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
    marginBottom: 4,
  },
  eventDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  eventTime: {
    fontSize: 14,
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
  upcomingBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  upcomingText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 22,
  },
});
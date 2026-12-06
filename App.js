import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@trenink_day_data_v1';

export default function App() {
  const [days, setDays] = useState(['Trénink A', 'Trénink B', 'Nohy']);
  const [selectedDay, setSelectedDay] = useState('Trénink A');
  const [exercises, setExercises] = useState([]);

  const [name, setName] = useState('');
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');

  // Stopky na pauzu
  const [seconds, setSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  // Načtení uložených dat při spuštění (offline)
  useEffect(() => {
    loadData();
  }, []);

  // Uložení dat při každé změně
  useEffect(() => {
    saveData();
  }, [exercises, days]);

  // Časovač stopek
  useEffect(() => {
    let interval = null;
    if (timerRunning) {
      interval = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [timerRunning]);

  const loadData = async () => {
    try {
      const json = await AsyncStorage.getItem(STORAGE_KEY);
      if (json !== null) {
        const parsed = JSON.parse(json);
        if (parsed.exercises) setExercises(parsed.exercises);
        if (parsed.days) setDays(parsed.days);
      }
    } catch (e) {
      console.log('Chyba načítání', e);
    }
  };

  const saveData = async () => {
    try {
      const data = JSON.stringify({ exercises, days });
      await AsyncStorage.setItem(STORAGE_KEY, data);
    } catch (e) {
      console.log('Chyba ukládání', e);
    }
  };

  const addExercise = () => {
    if (!name.trim()) {
      Alert.alert('Chybí název', 'Zadej prosím název cviku.');
      return;
    }
    const newExercise = {
      id: Date.now().toString(),
      day: selectedDay,
      name: name.trim(),
      weight: weight.trim() || '0',
      reps: reps.trim() || '10',
      setsDone: 0,
    };
    setExercises([newExercise, ...exercises]);
    setName('');
    setWeight('');
    setReps('');
  };

  const incrementSet = (id) => {
    setExercises(
      exercises.map((ex) =>
        ex.id === id ? { ...ex, setsDone: ex.setsDone + 1 } : ex
      )
    );
    // Automaticky spustí stopky na pauzu po dokončení série
    setSeconds(0);
    setTimerRunning(true);
  };

  const resetSets = (id) => {
    setExercises(
      exercises.map((ex) => (ex.id === id ? { ...ex, setsDone: 0 } : ex))
    );
  };

  const deleteExercise = (id) => {
    setExercises(exercises.filter((ex) => ex.id !== id));
  };

  const formatTime = (sec) => {
    const mins = Math.floor(sec / 60);
    const remSec = sec % 60;
    return `${mins}:${remSec < 10 ? '0' : ''}${remSec}`;
  };

  const filteredExercises = exercises.filter((ex) => ex.day === selectedDay);

  return (
    <SafeAreaView style={styles.container}>
      {/* Hlavička a stopky */}
      <View style={styles.header}>
        <Text style={styles.title}>TRENINK DAY</Text>
        <View style={styles.timerBox}>
          <Text style={styles.timerText}>Pauza: {formatTime(seconds)}</Text>
          <TouchableOpacity
            style={styles.timerBtn}
            onPress={() => setTimerRunning(!timerRunning)}
          >
            <Text style={styles.timerBtnText}>
              {timerRunning ? 'Stop' : 'Start'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.timerBtn, { backgroundColor: '#444' }]}
            onPress={() => {
              setTimerRunning(false);
              setSeconds(0);
            }}
          >
            <Text style={styles.timerBtnText}>0:00</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Výběr tréninkového dne */}
      <View style={styles.daysRow}>
        {days.map((day) => (
          <TouchableOpacity
            key={day}
            style={[
              styles.dayTab,
              selectedDay === day && styles.dayTabActive,
            ]}
            onPress={() => setSelectedDay(day)}
          >
            <Text
              style={[
                styles.dayTabText,
                selectedDay === day && styles.dayTabTextActive,
              ]}
            >
              {day}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Formulář pro přidání cviku */}
      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Název cviku (např. Benchpress)"
          placeholderTextColor="#888"
          value={name}
          onChangeText={setName}
        />
        <View style={styles.rowInputs}>
          <TextInput
            style={[styles.input, styles.halfInput]}
            placeholder="Váha (kg)"
            placeholderTextColor="#888"
            keyboardType="numeric"
            value={weight}
            onChangeText={setWeight}
          />
          <TextInput
            style={[styles.input, styles.halfInput]}
            placeholder="Opakování"
            placeholderTextColor="#888"
            keyboardType="numeric"
            value={reps}
            onChangeText={setReps}
          />
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={addExercise}>
          <Text style={styles.addBtnText}>+ Přidat cvik do {selectedDay}</Text>
        </TouchableOpacity>
      </View>

      {/* Seznam cviků */}
      <ScrollView style={styles.list}>
        {filteredExercises.length === 0 ? (
          <Text style={styles.emptyText}>
            Zatím tu nemáš žádné cviky pro {selectedDay}. Přidej první nahoře!
          </Text>
        ) : (
          filteredExercises.map((ex) => (
            <View key={ex.id} style={styles.card}>
              <View style={styles.cardInfo}>
                <Text style={styles.cardTitle}>{ex.name}</Text>
                <Text style={styles.cardSub}>
                  {ex.weight} kg × {ex.reps} opakování
                </Text>
                <Text style={styles.setsCount}>
                  Hotové série: {ex.setsDone}
                </Text>
              </View>

              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={styles.setBtn}
                  onPress={() => incrementSet(ex.id)}
                >
                  <Text style={styles.setBtnText}>+1 série</Text>
                </TouchableOpacity>

                <View style={styles.smallActions}>
                  <TouchableOpacity onPress={() => resetSets(ex.id)}>
                    <Text style={styles.resetText}>Reset</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => deleteExercise(ex.id)}>
                    <Text style={styles.deleteText}>Smazat</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    paddingTop: 35,
    paddingHorizontal: 15,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  title: {
    color: '#00E676',
    fontSize: 22,
    fontWeight: 'bold',
  },
  timerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    padding: 6,
    borderRadius: 8,
  },
  timerText: {
    color: '#FFF',
    fontWeight: 'bold',
    marginRight: 8,
  },
  timerBtn: {
    backgroundColor: '#00E676',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 5,
    marginLeft: 4,
  },
  timerBtnText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 12,
  },
  daysRow: {
    flexDirection: 'row',
    marginBottom: 15,
    justifyContent: 'space-between',
  },
  dayTab: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: '#1E1E1E',
    marginHorizontal: 3,
    borderRadius: 8,
    alignItems: 'center',
  },
  dayTabActive: {
    backgroundColor: '#00E676',
  },
  dayTabText: {
    color: '#AAA',
    fontWeight: 'bold',
  },
  dayTabTextActive: {
    color: '#000',
  },
  form: {
    backgroundColor: '#1E1E1E',
    padding: 12,
    borderRadius: 10,
    marginBottom: 15,
  },
  input: {
    backgroundColor: '#2C2C2C',
    color: '#FFF',
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
    fontSize: 15,
  },
  rowInputs: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfInput: {
    width: '48%',
  },
  addBtn: {
    backgroundColor: '#00E676',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  addBtnText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 16,
  },
  list: {
    flex: 1,
  },
  emptyText: {
    color: '#777',
    textAlign: 'center',
    marginTop: 30,
    fontSize: 15,
  },
  card: {
    backgroundColor: '#1E1E1E',
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardInfo: {
    flex: 1,
  },
  cardTitle: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  cardSub: {
    color: '#BBB',
    marginTop: 3,
  },
  setsCount: {
    color: '#00E676',
    fontWeight: 'bold',
    marginTop: 5,
  },
  cardActions: {
    alignItems: 'flex-end',
  },
  setBtn: {
    backgroundColor: '#00E676',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
  },
  setBtnText: {
    color: '#000',
    fontWeight: 'bold',
  },
  smallActions: {
    flexDirection: 'row',
    marginTop: 8,
  },
  resetText: {
    color: '#FFA726',
    marginRight: 12,
    fontSize: 13,     
      },          
    });

  
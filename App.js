import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Vibration,
  Alert,
  StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@trenink_v2';

const INIT = {
  days: [
    {
      id: 'd1',
      name: 'Den A (Vrch)',
      exs: [
        {
          id: 'e1',
          name: 'Benchpress',
          note: 'Lopatky u sebe',
          sets: [
            { id: 's1', w: 60, r: 10, ok: false },
            { id: 's2', w: 70, r: 8, ok: false },
          ],
        },
        {
          id: 'e2',
          name: 'Přítahy v předklonu',
          note: 'Nadhmat',
          sets: [{ id: 's3', w: 50, r: 10, ok: false }],
        },
      ],
    },
    {
      id: 'd2',
      name: 'Den B (Nohy)',
      exs: [
        {
          id: 'e3',
          name: 'Dřepy s osou',
          note: 'Paty na zemi',
          sets: [{ id: 's4', w: 70, r: 10, ok: false }],
        },
      ],
    },
  ],
  hist: [],
  pr: {},
};

export default function App() {
  const [data, setData] = useState(INIT);
  const [tab, setTab] = useState('w');
  const [dayId, setDayId] = useState('d1');
  const [addDayOpen, setAddDayOpen] = useState(false);
  const [newDay, setNewDay] = useState('');
  const [editDay, setEditDay] = useState(false);
  const [dayText, setDayText] = useState('');
  const [exName, setExName] = useState('');
  const [exNote, setExNote] = useState('');
  const [sec, setSec] = useState(90);
  const [run, setRun] = useState(false);
  const [targetW, setTargetW] = useState('80');
  const [barW, setBarW] = useState(20);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((s) => {
      if (s) {
        const p = JSON.parse(s);
        setData(p);
        if (p.days && p.days[0]) setDayId(p.days[0].id);
      }
    });
  }, []);

  const save = (u) => {
    setData(u);
    AsyncStorage.setItem(KEY, JSON.stringify(u));
  };

  useEffect(() => {
    if (!run) return;
    if (sec <= 0) {
      setRun(false);
      Vibration.vibrate([0, 500, 200, 500]);
      Alert.alert('Pauza skončila! 💪', 'Jdeme na další sérii.');
      return;
    }
    const t = setInterval(() => setSec((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [run, sec]);

  const day = data.days.find((d) => d.id === dayId) || data.days[0];
  const fmt = (s) => `${Math.floor(s / 60)}:${s % 60 < 10 ? '0' : ''}${s % 60}`;

  const createDay = () => {
    if (!newDay.trim()) return;
    const d = { id: 'd' + Date.now(), name: newDay.trim(), exs: [] };
    save({ ...data, days: [...data.days, d] });
    setDayId(d.id);
    setNewDay('');
    setAddDayOpen(false);
  };

  const renameDay = () => {
    if (!dayText.trim()) return;
    save({
      ...data,
      days: data.days.map((d) =>
        d.id === day.id ? { ...d, name: dayText.trim() } : d
      ),
    });
    setEditDay(false);
  };

  const delDay = () => {
    if (data.days.length <= 1) {
      Alert.alert('Chyba', 'Musí zůstat alespoň 1 den.');
      return;
    }
    const rem = data.days.filter((d) => d.id !== day.id);
    save({ ...data, days: rem });
    setDayId(rem[0].id);
  };

  const addEx = () => {
    if (!exName.trim()) return;
    const e = {
      id: 'e' + Date.now(),
      name: exName.trim(),
      note: exNote.trim(),
      sets: [{ id: 's' + Date.now(), w: 20, r: 10, ok: false }],
    };
    save({
      ...data,
      days: data.days.map((d) =>
        d.id === day.id ? { ...d, exs: [...d.exs, e] } : d
      ),
    });
    setExName('');
    setExNote('');
  };

  const delEx = (eid) =>
    save({
      ...data,
      days: data.days.map((d) =>
        d.id === day.id ? { ...d, exs: d.exs.filter((e) => e.id !== eid) } : d
      ),
    });

  const addSet = (eid) =>
    save({
      ...data,
      days: data.days.map((d) =>
        d.id !== day.id
          ? d
          : {
              ...d,
              exs: d.exs.map((e) => {
                if (e.id !== eid) return e;
                const last = e.sets[e.sets.length - 1] || { w: 20, r: 10 };
                return {
                  ...e,
                  sets: [
                    ...e.sets,
                    {
                      id: 's' + Date.now() + Math.random(),
                      w: last.w,
                      r: last.r,
                      ok: false,
                    },
                  ],
                };
              }),
            }
      ),
    });

  const delSet = (eid, sid) =>
    save({
      ...data,
      days: data.days.map((d) =>
        d.id !== day.id
          ? d
          : {
              ...d,
              exs: d.exs.map((e) =>
                e.id === eid
                  ? { ...e, sets: e.sets.filter((s) => s.id !== sid) }
                  : e
              ),
            }
      ),
    });

  const updSet = (eid, sid, f, val, delta) => {
    let prHit = null;
    const uDays = data.days.map((d) =>
      d.id !== day.id
        ? d
        : {
            ...d,
            exs: d.exs.map((e) =>
              e.id !== eid
                ? e
                : {
                    ...e,
                    sets: e.sets.map((s) => {
                      if (s.id !== sid) return s;
                      const nv = delta ? Math.max(0, s[f] + val) : val;
                      const ns = { ...s, [f]: nv };
                      if (
                        f === 'ok' &&
                        nv === true &&
                        ns.w > (data.pr[e.name.toLowerCase()] || 0)
                      ) {
                        prHit = {
                          k: e.name.toLowerCase(),
                          name: e.name,
                          w: ns.w,
                        };
                      }
                      return ns;
                    }),
                  }
            ),
          }
    );
    const uPr = { ...data.pr };
    if (prHit) {
      uPr[prHit.k] = prHit.w;
      Alert.alert('🏆 NOVÝ REKORD!', `${prHit.name}: ${prHit.w} kg!`);
    }
    save({ ...data, days: uDays, pr: uPr });
  };

  const finish = () => {
    const doneEx = day.exs
      .map((e) => ({ name: e.name, sets: e.sets.filter((s) => s.ok) }))
      .filter((e) => e.sets.length > 0);
    if (!doneEx.length) {
      Alert.alert('Nic není hotovo', 'Odškrtni si (✓) alespoň jednu sérii.');
      return;
    }
    const vol = doneEx.reduce(
      (a, e) => a + e.sets.reduce((b, s) => b + s.w * s.r, 0),
      0
    );
    const n = new Date();
    const dt = `${n.getDate()}.${n.getMonth() + 1}.${n.getFullYear()}`;
    const reset = data.days.map((d) =>
      d.id === day.id
        ? {
            ...d,
            exs: d.exs.map((e) => ({
              ...e,
              sets: e.sets.map((s) => ({ ...s, ok: false })),
            })),
          }
        : d
    );
    save({
      ...data,
      days: reset,
      hist: [
        { id: 'h' + Date.now(), dt, day: day.name, vol, exs: doneEx },
        ...data.hist,
      ],
    });
    Alert.alert('Uloženo! 🔥', `Nazvedáno celkem ${vol} kg.`);
  };

  const getPlates = () => {
    let rem = ((parseFloat(targetW) || 0) - barW) / 2;
    if (rem <= 0) return [];
    const res = [];
    for (let p of [25, 20, 15, 10, 5, 2.5, 1.25]) {
      const c = Math.floor(rem / p);
      if (c > 0) {
        res.push({ p, c });
        rem = Math.round((rem - c * p) * 100) / 100;
      }
    }
    return res;
  };

  return (
    <SafeAreaView style={st.box}>
      <StatusBar barStyle="light-content" backgroundColor="#0D1117" />
      <View style={st.hdr}>
        <Text style={st.tit}>TRENINK DAY</Text>
        <Text style={st.sub}>PRO OFFLINE</Text>
      </View>

      <View style={st.nav}>
        {[
          ['w', '🏋️ Trénink'],
          ['h', `📅 Historie (${data.hist.length})`],
          ['p', '⚖️ Kotouče'],
        ].map(([k, lbl]) => (
          <TouchableOpacity
            key={k}
            style={[st.nBtn, tab === k && st.nAct]}
            onPress={() => setTab(k)}
          >
            <Text style={[st.nTxt, tab === k && { color: '#FFF' }]}>{lbl}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'w' && (
        <ScrollView style={st.pad} contentContainerStyle={{ paddingBottom: 40 }}>
          <View style={st.card}>
            <View style={st.rowBetween}>
              <Text style={st.muted}>⏱️ PAUZA</Text>
              <Text style={st.time}>{fmt(sec)}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              {[60, 90, 120].map((s) => (
                <TouchableOpacity
                  key={s}
                  style={st.pBtn}
                  onPress={() => {
                    setSec(s);
                    setRun(true);
                  }}
                >
                  <Text style={st.txt}>{s}s</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={[
                  st.cBtn,
                  { backgroundColor: run ? '#DA3633' : '#238636' },
                ]}
                onPress={() => setRun(!run)}
              >
                <Text style={st.bTxt}>{run ? 'Stop' : 'Start'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginBottom: 12 }}
          >
            {data.days.map((d) => (
              <TouchableOpacity
                key={d.id}
                style={[st.chip, dayId === d.id && st.chipAct]}
                onPress={() => {
                  setDayId(d.id);
                  setEditDay(false);
                }}
              >
                <Text style={st.bTxt}>{d.name}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[st.chip, { borderColor: '#3FB950' }]}
              onPress={() => setAddDayOpen(!addDayOpen)}
            >
              <Text style={{ color: '#3FB950', fontWeight: '700' }}>+ Den</Text>
            </TouchableOpacity>
          </ScrollView>

          {addDayOpen && (
            <View style={st.card}>
              <TextInput
                style={st.inp}
                placeholder="Název dne..."
                placeholderTextColor="#8B949E"
                value={newDay}
                onChangeText={setNewDay}
              />
              <TouchableOpacity style={st.gBtn} onPress={createDay}>
                <Text style={st.bTxt}>Vytvořit den</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={[st.rowBetween, { marginBottom: 10 }]}>
            {editDay ? (
              <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>
                <TextInput
                  style={[st.inp, { flex: 1, marginBottom: 0 }]}
                  value={dayText}
                  onChangeText={setDayText}
                />
                <TouchableOpacity style={st.gBtn} onPress={renameDay}>
                  <Text style={st.bTxt}>OK</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <Text style={st.secTit}>{day.name}</Text>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <TouchableOpacity
                    onPress={() => {
                      setDayText(day.name);
                      setEditDay(true);
                    }}
                  >
                    <Text style={{ color: '#58A6FF' }}>✏️ Název</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={delDay}>
                    <Text style={{ color: '#F85149' }}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>

          {day.exs.map((e) => (
            <View key={e.id} style={st.card}>
              <View style={st.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={st.exTit}>{e.name}</Text>
                  {e.note ? <Text style={st.muted}>📝 {e.note}</Text> : null}
                  {data.pr[e.name.toLowerCase()] ? (
                    <Text style={st.pr}>
                      🏆 Rekord: {data.pr[e.name.toLowerCase()]} kg
                    </Text>
                  ) : null}
                </View>
                <TouchableOpacity onPress={() => delEx(e.id)}>
                  <Text style={{ color: '#F85149', fontSize: 16 }}>✕</Text>
                </TouchableOpacity>
              </View>

              {e.sets.map((s, i) => (
                <View key={s.id} style={[st.sRow, s.ok && st.sRowOk]}>
                  <Text style={st.muted}>{i + 1}.</Text>
                  <View style={st.step}>
                    <TouchableOpacity
                      style={st.sBtn}
                      onPress={() => updSet(e.id, s.id, 'w', -2.5, true)}
                    >
                      <Text style={st.bTxt}>-</Text>
                    </TouchableOpacity>
                    <Text style={st.val}>{s.w} kg</Text>
                    <TouchableOpacity
                      style={st.sBtn}
                      onPress={() => updSet(e.id, s.id, 'w', 2.5, true)}
                    >
                      <Text style={st.bTxt}>+</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={st.step}>
                    <TouchableOpacity
                      style={st.sBtn}
                      onPress={() => updSet(e.id, s.id, 'r', -1, true)}
                    >
                      <Text style={st.bTxt}>-</Text>
                    </TouchableOpacity>
                    <Text style={st.val}>{s.r}x</Text>
                    <TouchableOpacity
                      style={st.sBtn}
                      onPress={() => updSet(e.id, s.id, 'r', 1, true)}
                    >
                      <Text style={st.bTxt}>+</Text>
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity
                    style={[st.chk, s.ok && st.chkOk]}
                    onPress={() => updSet(e.id, s.id, 'ok', !s.ok, false)}
                  >
                    <Text style={st.bTxt}>{s.ok ? '✓' : ''}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => delSet(e.id, s.id)}>
                    <Text style={st.muted}>−</Text>
                  </TouchableOpacity>
                </View>
              ))}
              <TouchableOpacity style={st.addS} onPress={() => addSet(e.id)}>
                <Text style={{ color: '#58A6FF', fontWeight: '700' }}>
                  + Série
                </Text>
              </TouchableOpacity>
            </View>
          ))}

          <View style={st.card}>
            <Text style={[st.txt, { marginBottom: 8 }]}>Přidat nový cvik</Text>
            <TextInput
              style={st.inp}
              placeholder="Název cviku..."
              placeholderTextColor="#8B949E"
              value={exName}
              onChangeText={setExName}
            />
            <TextInput
              style={st.inp}
              placeholder="Poznámka (úchop, lavice)..."
              placeholderTextColor="#8B949E"
              value={exNote}
              onChangeText={setExNote}
            />
            <TouchableOpacity style={st.gBtn} onPress={addEx}>
              <Text style={st.bTxt}>+ Přidat cvik</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={st.finBtn} onPress={finish}>
            <Text style={st.bTxt}>🏁 ULOŽIT DNEŠNÍ TRÉNINK</Text>
          </TouchableOpacity>
        </ScrollView>
      )}

      {tab === 'h' && (
        <ScrollView style={st.pad} contentContainerStyle={{ paddingBottom: 40 }}>
          <Text style={[st.secTit, { marginBottom: 8 }]}>🏆 Osobní rekordy</Text>
          {Object.keys(data.pr).length === 0 ? (
            <Text style={st.muted}>
              Odškrtni sérii (✓) pro uložení rekordu.
            </Text>
          ) : (
            Object.entries(data.pr).map(([k, w]) => (
              <View
                key={k}
                style={[st.card, st.rowBetween, { borderColor: '#D29922' }]}
              >
                <Text style={st.txt}>{k.toUpperCase()}</Text>
                <Text style={st.pr}>{w} kg</Text>
              </View>
            ))
          )}

          <Text style={[st.secTit, { marginTop: 14, marginBottom: 8 }]}>
            📅 Historie
          </Text>
          {data.hist.length === 0 ? (
            <Text style={st.muted}>Zatím žádný uložený trénink.</Text>
          ) : (
            data.hist.map((h) => (
              <View key={h.id} style={st.card}>
                <View style={st.rowBetween}>
                  <Text style={{ color: '#3FB950', fontWeight: '800' }}>
                    {h.day}
                  </Text>
                  <Text style={st.muted}>{h.dt}</Text>
                </View>
                <Text style={{ color: '#58A6FF', marginVertical: 4 }}>
                  Objem: {h.vol} kg
                </Text>
                {h.exs.map((e, i) => (
                  <Text key={i} style={st.txt}>
                    • {e.name}:{' '}
                    {e.sets.map((s) => `${s.w}kg×${s.r}`).join(', ')}
                  </Text>
                ))}
              </View>
            ))
          )}
        </ScrollView>
      )}

      {tab === 'p' && (
        <ScrollView style={st.pad}>
          <Text style={[st.secTit, { marginBottom: 10 }]}>
            ⚖️ Kalkulačka kotoučů
          </Text>
          <View style={st.card}>
            <Text style={st.muted}>Cílová váha celkem (kg):</Text>
            <TextInput
              style={[
                st.inp,
                {
                  fontSize: 22,
                  fontWeight: '800',
                  textAlign: 'center',
                  marginTop: 6,
                },
              ]}
              keyboardType="numeric"
              value={targetW}
              onChangeText={setTargetW}
            />
            <Text style={st.muted}>Váha osy:</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginVertical: 8 }}>
              {[20, 15, 10].map((w) => (
                <TouchableOpacity
                  key={w}
                  style={[st.pBtn, barW === w && st.nAct, { flex: 1 }]}
                  onPress={() => setBarW(w)}
                >
                  <Text style={st.bTxt}>{w} kg</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={[st.txt, { marginVertical: 6 }]}>
              Nalož na KAŽDOU stranu osy:
            </Text>
            {getPlates().length === 0 ? (
              <Text style={st.muted}>Zadej váhu vyšší než osa.</Text>
            ) : (
              getPlates().map((x, i) => (
                <View key={i} style={[st.sRow, st.rowBetween]}>
                  <Text style={st.txt}>{x.p} kg kotouč</Text>
                  <Text style={{ color: '#3FB950', fontWeight: '800' }}>
                    {x.c}× na stranu
                  </Text>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  box: { flex: 1, backgroundColor: '#0D1117' },
  hdr: {
    padding: 14,
    backgroundColor: '#161B22',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tit: { color: '#3FB950', fontSize: 20, fontWeight: '900' },
  sub: { color: '#8B949E', fontSize: 11, fontWeight: '700' },
  nav: { flexDirection: 'row', backgroundColor: '#161B22', padding: 6, gap: 6 },
  nBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#21262D',
  },
  nAct: { backgroundColor: '#238636' },
  nTxt: { color: '#8B949E', fontWeight: '700', fontSize: 12 },
  pad: { flex: 1, padding: 12 },
  card: {
    backgroundColor: '#161B22',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#30363D',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  time: { color: '#58A6FF', fontSize: 26, fontWeight: '900' },
  pBtn: {
    backgroundColor: '#21262D',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  chip: {
    backgroundColor: '#21262D',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#30363D',
  },
  chipAct: { backgroundColor: '#1F6FEB', borderColor: '#58A6FF' },
  secTit: { color: '#F0F6FC', fontSize: 18, fontWeight: '800' },
  exTit: { color: '#F0F6FC', fontSize: 16, fontWeight: '800' },
  pr: { color: '#D29922', fontWeight: '700', fontSize: 13 },
  sRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0D1117',
    padding: 6,
    borderRadius: 8,
    marginTop: 6,
  },
  sRowOk: { backgroundColor: '#12261E', borderColor: '#238636', borderWidth: 1 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sBtn: {
    backgroundColor: '#21262D',
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  val: {
    color: '#F0F6FC',
    fontWeight: '700',
    minWidth: 50,
    textAlign: 'center',
    fontSize: 13,
  },
  chk: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#30363D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chkOk: { backgroundColor: '#238636', borderColor: '#3FB950' },
  addS: {
    marginTop: 8,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: 6,
    backgroundColor: '#21262D',
  },
  inp: {
    backgroundColor: '#0D1117',
    color: '#F0F6FC',
    borderWidth: 1,
    borderColor: '#30363D',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  gBtn: {
    backgroundColor: '#238636',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  finBtn: {
    backgroundColor: '#1F6FEB',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  txt: { color: '#C9D1D9', fontWeight: '600' },
  bTxt: { color: '#FFFFFF', fontWeight: '800' },
  muted: { color: '#8B949E', fontSize: 12 },
});

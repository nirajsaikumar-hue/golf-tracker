// ─────────────────────────────────────────────
// SessionHistoryScreen — View saved sessions with search
// ─────────────────────────────────────────────
import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { PracticeSession, RootStackParamList, Student, Direction, Ring } from '../types';
import { getSessions, deleteSession, getStudents } from '../storage/SessionStorage';
import { useSession } from '../context/SessionContext';
import { Colors, Spacing, Typography, BorderRadius, Shadow } from '../constants/theme';

import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

type Nav = NativeStackNavigationProp<RootStackParamList, 'History'>;

const RATING_COLOR: Record<string, string> = {
  Good: Colors.good,
  Okay: Colors.okay,
  Ugly: Colors.ugly,
};

const RING_COLOR_MAP: Record<number, string> = {
  0: Colors.targetCenter,
  1: Colors.targetRing1,
  2: Colors.targetRing2,
  3: Colors.targetRing3,
};


const computeQuickScore = (session: PracticeSession): number => {
  const ratings = [
    session.preShotRoutine.grip,
    session.preShotRoutine.alignment,
    session.preShotRoutine.stance,
    session.duringShot.backswingComplete,
    session.duringShot.holdFinish,
    session.duringShot.divotContact,
  ];
  const scored: number[] = ratings.map((r) =>
    r === 'Good' ? 100 : r === 'Okay' ? 50 : r === 'Ugly' ? 0 : 0
  );
  const ratingAvg = scored.reduce((a: number, b: number) => a + b, 0) / Math.max(ratings.filter(Boolean).length, 1);
  const ringScore = [100, 80, 40, 0][session.shotOutcome.ring ?? 3] ?? 0;
  return Math.round(ratingAvg * 0.7 + ringScore * 0.3);
};

interface GroupedSession {
  sessionId: string;
  studentId: string;
  studentName: string;
  timestamp: string;
  shots: PracticeSession[];
}

const generateHtml = (studentName: string, shots: (PracticeSession | null)[], timestamp: string, sessionNumber: number): string => {
  const counts = {
    'Long Left': 0, 'Long': 0, 'Long Right': 0,
    'Left': 0, 'Center': 0, 'Right': 0,
    'Short Left': 0, 'Short': 0, 'Short Right': 0,
  };
  shots.forEach(s => {
    if (!s) return;
    const ring = s.shotOutcome.ring;
    const dir = s.shotOutcome.outcomeDirection;
    if (ring === 0) {
      counts['Center']++;
    } else if (dir && dir in counts) {
      counts[dir as keyof typeof counts]++;
    }
  });

  let rowsHtml = '';
  for (let i = 1; i <= 12; i++) {
    const shot = shots[i - 1];
    if (shot) {
      const gripColor = shot.preShotRoutine.grip === 'Good' ? '#16A34A' : shot.preShotRoutine.grip === 'Okay' ? '#D97706' : shot.preShotRoutine.grip === 'Ugly' ? '#DC2626' : '#0F172A';
      const alignmentColor = shot.preShotRoutine.alignment === 'Good' ? '#16A34A' : shot.preShotRoutine.alignment === 'Okay' ? '#D97706' : shot.preShotRoutine.alignment === 'Ugly' ? '#DC2626' : '#0F172A';
      const stanceColor = shot.preShotRoutine.stance === 'Good' ? '#16A34A' : shot.preShotRoutine.stance === 'Okay' ? '#D97706' : shot.preShotRoutine.stance === 'Ugly' ? '#DC2626' : '#0F172A';
      const backswingColor = shot.duringShot.backswingComplete === 'Good' ? '#16A34A' : shot.duringShot.backswingComplete === 'Okay' ? '#D97706' : shot.duringShot.backswingComplete === 'Ugly' ? '#DC2626' : '#0F172A';
      const holdFinishColor = shot.duringShot.holdFinish === 'Good' ? '#16A34A' : shot.duringShot.holdFinish === 'Okay' ? '#D97706' : shot.duringShot.holdFinish === 'Ugly' ? '#DC2626' : '#0F172A';
      const divotContactColor = shot.duringShot.divotContact === 'Good' ? '#16A34A' : shot.duringShot.divotContact === 'Okay' ? '#D97706' : shot.duringShot.divotContact === 'Ugly' ? '#DC2626' : '#0F172A';
      const ringColor = shot.shotOutcome.ring === 0 ? '#00D4AA' : shot.shotOutcome.ring === 1 ? '#22C55E' : shot.shotOutcome.ring === 2 ? '#F59E0B' : shot.shotOutcome.ring === 3 ? '#DC2626' : '#0F172A';

      rowsHtml += `
        <tr>
          <td><strong>${i}</strong></td>
          <td>${shot.shotIntention.targetDistance ?? ''}</td>
          <td>${shot.shotIntention.club ?? ''}</td>
          <td style="color: ${gripColor}; font-weight: 600;">${shot.preShotRoutine.grip ?? ''}</td>
          <td style="color: ${alignmentColor}; font-weight: 600;">${shot.preShotRoutine.alignment ?? ''}</td>
          <td style="color: ${stanceColor}; font-weight: 600;">${shot.preShotRoutine.stance ?? ''}</td>
          <td style="color: ${backswingColor}; font-weight: 600;">${shot.duringShot.backswingComplete ?? ''}</td>
          <td style="color: ${holdFinishColor}; font-weight: 600;">${shot.duringShot.holdFinish ?? ''}</td>
          <td style="color: ${divotContactColor}; font-weight: 600;">${shot.duringShot.divotContact ?? ''}</td>
          <td style="color: ${ringColor}; font-weight: 600;">${shot.shotOutcome.ring !== null ? (shot.shotOutcome.ring === 0 ? 'Center' : 'Ring ' + shot.shotOutcome.ring) : ''}</td>
          <td>${shot.shotOutcome.outcomeDirection ?? ''}</td>
        </tr>
      `;
    } else {
      rowsHtml += `
        <tr>
          <td><strong>${i}</strong></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
          <td></td>
        </tr>
      `;
    }
  }

  const svgDotsHtml = shots
    .filter((s): s is PracticeSession => s !== null)
    .map(s => {
      if (s.shotOutcome.impactPoint && typeof s.shotOutcome.impactPoint.x === 'number' && typeof s.shotOutcome.impactPoint.y === 'number') {
        return s.shotOutcome.impactPoint;
      }
      
      const ring = s.shotOutcome.ring;
      const dir = s.shotOutcome.outcomeDirection;
      if (ring === null) return null;
      if (ring === 0) return { x: 140, y: 140 };
      if (!dir) return null;
      
      const radii = [0, 42, 80, 115];
      const r = radii[ring];
      
      const angles: Record<string, number> = {
        'Long': -90,
        'Long Left': -135,
        'Left': 180,
        'Short Left': 135,
        'Short': 90,
        'Short Right': 45,
        'Right': 0,
        'Long Right': -45,
        'Center': 0,
      };
      
      const angleDeg = angles[dir] ?? 0;
      const angleRad = (angleDeg * Math.PI) / 180;
      
      return {
        x: 140 + r * Math.cos(angleRad),
        y: 140 + r * Math.sin(angleRad),
      };
    })
    .filter((p): p is { x: number; y: number } => p !== null && p !== undefined)
    .map(p => `<circle cx="${p.x}" cy="${p.y}" r="6.5" fill="#22C55E" stroke="#FFFFFF" stroke-width="2" />`)
    .join('\n');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Golf Practice Sheet</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0F172A;
      margin: 20px;
      background-color: #F8FAFC;
    }
    .sheet {
      background-color: #ffffff;
      padding: 30px;
      border-radius: 12px;
      box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
      max-width: 900px;
      margin: 0 auto;
    }
    h1 {
      text-align: center;
      font-size: 28px;
      margin-bottom: 20px;
      color: #0F172A;
    }
    .meta-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 20px;
      font-weight: 600;
      border-bottom: 2px solid #E2E8F0;
      padding-bottom: 10px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 30px;
      font-size: 13px;
    }
    th, td {
      border: 1px solid #CBD5E1;
      padding: 8px;
      text-align: center;
    }
    th {
      background-color: #F1F5F9;
      font-weight: 700;
    }
    .section-header {
      background-color: #E2E8F0;
      font-weight: 800;
    }
    .diagram-container {
      display: flex;
      justify-content: space-around;
      align-items: center;
      margin-top: 30px;
      flex-wrap: wrap;
      gap: 20px;
    }
    .legend {
      border: 1px solid #CBD5E1;
      padding: 15px;
      border-radius: 8px;
      background-color: #F8FAFC;
      min-width: 200px;
    }
    .legend h3 {
      margin-top: 0;
      font-size: 14px;
      border-bottom: 1px solid #E2E8F0;
      padding-bottom: 5px;
    }
    .legend p {
      font-size: 12px;
      margin: 5px 0;
    }
    .grid-table {
      border-collapse: collapse;
      margin-top: 10px;
      font-size: 12px;
      width: 240px;
      background-color: #ffffff;
    }
    .grid-table td {
      border: 1px solid #CBD5E1;
      padding: 8px;
      width: 80px;
      height: 50px;
      text-align: center;
    }
    .grid-center {
      background-color: #DCFCE7;
      color: #15803D;
      font-weight: 700;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <h1>Golf Practice Sheet</h1>
    <div class="meta-row">
      <div>Student: ${studentName}</div>
      <div>Session: Session ${sessionNumber}</div>
      <div>Date: ${new Date(timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
    </div>
    
    <table>
      <thead>
        <tr class="section-header">
          <th colspan="3">1. Shot Intention</th>
          <th colspan="3">2. Pre-Shot Routine</th>
          <th colspan="3">3. During the Shot</th>
          <th colspan="2">4. Outcome</th>
        </tr>
        <tr>
          <th>Shot</th>
          <th>Target Distance</th>
          <th>Club</th>
          <th>Grip</th>
          <th>Alignment</th>
          <th>Stance</th>
          <th>Backswing</th>
          <th>Hold Finish</th>
          <th>Contact</th>
          <th>Ring</th>
          <th>Direction</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>
    
    <div class="diagram-container">
      <div class="legend">
        <h3>Outcome Target Map - ${studentName}</h3>
        <p><strong style="color: #22C55E;">●</strong> Ring 1 = Very Close</p>
        <p><strong style="color: #F59E0B;">●</strong> Ring 2 = Acceptable Miss</p>
        <p><strong style="color: #EF4444;">●</strong> Ring 3 = Poor Miss</p>
        <p><strong style="color: #00D4AA;">●</strong> Center = Perfect</p>
      </div>
      <div>
        <svg xmlns="http://www.w3.org/2000/svg" width="280" height="280" viewBox="0 0 280 280">
          <circle cx="140" cy="140" r="134" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1" />
          
          <line x1="140" y1="6" x2="140" y2="274" stroke="#CBD5E1" stroke-dasharray="4" />
          <line x1="6" y1="140" x2="274" y2="140" stroke="#CBD5E1" stroke-dasharray="4" />
          <line x1="45" y1="45" x2="235" y2="235" stroke="#CBD5E1" stroke-dasharray="4" />
          <line x1="45" y1="235" x2="235" y2="45" stroke="#CBD5E1" stroke-dasharray="4" />
          
          <circle cx="140" cy="140" r="130" fill="none" stroke="#EF4444" stroke-width="1.5" />
          <circle cx="140" cy="140" r="100" fill="none" stroke="#F59E0B" stroke-width="1.5" />
          <circle cx="140" cy="140" r="60" fill="none" stroke="#22C55E" stroke-width="1.5" />
          <circle cx="140" cy="140" r="24" fill="#00D4AA" stroke="#00D4AA" stroke-width="1.5" />
          
          <text x="140" y="144" text-anchor="middle" font-size="10" font-family="sans-serif" font-weight="700" fill="#FFFFFF">PIN</text>
          
          <text x="140" y="22" text-anchor="middle" font-size="8" font-family="sans-serif" font-weight="700" fill="#64748B">LONG</text>
          <text x="140" y="266" text-anchor="middle" font-size="8" font-family="sans-serif" font-weight="700" fill="#64748B">SHORT</text>
          <text x="22" y="143" text-anchor="middle" font-size="8" font-family="sans-serif" font-weight="700" fill="#64748B">LEFT</text>
          <text x="258" y="143" text-anchor="middle" font-size="8" font-family="sans-serif" font-weight="700" fill="#64748B">RIGHT</text>

          <!-- Diagonal Labels -->
          <text x="220" y="62" text-anchor="middle" font-size="8" font-family="sans-serif" font-weight="700" fill="#64748B">LONG RIGHT</text>
          <text x="60" y="62" text-anchor="middle" font-size="8" font-family="sans-serif" font-weight="700" fill="#64748B">LONG LEFT</text>
          <text x="220" y="224" text-anchor="middle" font-size="8" font-family="sans-serif" font-weight="700" fill="#64748B">SHORT RIGHT</text>
          <text x="60" y="224" text-anchor="middle" font-size="8" font-family="sans-serif" font-weight="700" fill="#64748B">SHORT LEFT</text>
          ${svgDotsHtml}
        </svg>
      </div>

      <!-- Tabular Distribution Grid Map -->
      <div style="display: flex; flex-direction: column; align-items: center;">
        <h3 style="margin-top: 0; font-size: 14px; color: #0F172A;">Shot Distribution (Landing Spots)</h3>
        <table class="grid-table">
          <tr>
            <td>Long Left<br/><strong>${counts['Long Left']}</strong></td>
            <td>Long<br/><strong>${counts['Long']}</strong></td>
            <td>Long Right<br/><strong>${counts['Long Right']}</strong></td>
          </tr>
          <tr>
            <td>Left<br/><strong>${counts['Left']}</strong></td>
            <td class="grid-center">PIN (Center)<br/><strong>${counts['Center']}</strong></td>
            <td>Right<br/><strong>${counts['Right']}</strong></td>
          </tr>
          <tr>
            <td>Short Left<br/><strong>${counts['Short Left']}</strong></td>
            <td>Short<br/><strong>${counts['Short']}</strong></td>
            <td>Short Right<br/><strong>${counts['Short Right']}</strong></td>
          </tr>
        </table>
      </div>
    </div>
  </div>
</body>
</html>
  `;
};

const generateCsv = (studentName: string, shots: (PracticeSession | null)[], timestamp: string, sessionNumber: number): string => {
  const counts = {
    'Long Left': 0, 'Long': 0, 'Long Right': 0,
    'Left': 0, 'Center': 0, 'Right': 0,
    'Short Left': 0, 'Short': 0, 'Short Right': 0,
  };
  
  shots.forEach(s => {
    if (!s) return;
    const ring = s.shotOutcome.ring;
    const dir = s.shotOutcome.outcomeDirection;
    if (ring === 0) {
      counts['Center']++;
    } else if (dir && dir in counts) {
      counts[dir as keyof typeof counts]++;
    }
  });

  let csv = `"Golf Practice Sheet"\n`;
  csv += `"Student","${studentName}"\n`;
  csv += `"Session","Session ${sessionNumber}"\n`;
  csv += `"Date","${new Date(timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}"\n\n`;
  
  csv += `"Shot","Target Distance","Club","Grip","Alignment","Stance","Backswing","Hold Finish","Contact","Ring","Direction"\n`;
  
  for (let i = 1; i <= 12; i++) {
    const shot = shots[i - 1];
    if (shot) {
      csv += `${i},${shot.shotIntention.targetDistance ?? ''},"${shot.shotIntention.club ?? ''}","${shot.preShotRoutine.grip ?? ''}","${shot.preShotRoutine.alignment ?? ''}","${shot.preShotRoutine.stance ?? ''}","${shot.duringShot.backswingComplete ?? ''}","${shot.duringShot.holdFinish ?? ''}","${shot.duringShot.divotContact ?? ''}","${shot.shotOutcome.ring !== null ? (shot.shotOutcome.ring === 0 ? 'Center' : 'Ring ' + shot.shotOutcome.ring) : ''}","${shot.shotOutcome.outcomeDirection ?? ''}"\n`;
    } else {
      csv += `${i},,,,,,,,,,\n`;
    }
  }

  csv += `\n"Shot Distribution Grid Map"\n`;
  csv += `"Long Left (${counts['Long Left']})","Long (${counts['Long']})","Long Right (${counts['Long Right']})"\n`;
  csv += `"Left (${counts['Left']})","Center/PIN (${counts['Center']})","Right (${counts['Right']})"\n`;
  csv += `"Short Left (${counts['Short Left']})","Short (${counts['Short']})","Short Right (${counts['Short Right']})"\n`;

  return csv;
};

const FlatShotCard: React.FC<{
  session: PracticeSession;
  studentName: string;
  onDelete: (id: string) => void;
}> = ({ session, studentName, onDelete }) => {
  const navigation = useNavigation<any>();
  const score = computeQuickScore(session);
  const date = new Date(session.timestamp);
  const dateStr = date.toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
  const timeStr = date.toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit',
  });

  const handleDelete = () => {
    Alert.alert(
      'Delete Shot',
      `Delete shot #${session.shotIntention.shotNumber} for ${studentName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => onDelete(session.id) },
      ]
    );
  };

  return (
    <TouchableOpacity
      style={styles.flatSessionCard}
      onPress={() => navigation.navigate('SessionDetail', { session })}
      activeOpacity={0.7}
    >
      <View style={[
        styles.scoreBadge,
        {
          borderColor: score >= 75 ? Colors.good : score >= 40 ? Colors.okay : Colors.ugly,
          backgroundColor: (score >= 75 ? Colors.good : score >= 40 ? Colors.okay : Colors.ugly) + '22'
        }
      ]}>
        <Text style={[
          styles.scoreBadgeText,
          { color: score >= 75 ? Colors.good : score >= 40 ? Colors.okay : Colors.ugly }
        ]}>{score}</Text>
      </View>
      <View style={styles.cardDetails}>
        <View style={styles.cardTopRow}>
          <Text style={styles.cardShotNum}>Shot {session.shotIntention.shotNumber} (Session {session.sessionNumber ?? 1})</Text>
          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation();
              navigation.navigate('StudentProfile', { studentId: session.studentId });
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.cardStudentName, { textDecorationLine: 'underline', color: Colors.textAccent }]}>
              🏌️‍♂️ {studentName}
            </Text>
          </TouchableOpacity>
        </View>
        <View style={styles.cardInfoRow}>
          <Text style={styles.cardClub}>Club: {session.shotIntention.club}</Text>
          <Text style={styles.cardDistance}>{session.shotIntention.targetDistance} yds</Text>
        </View>
        <View style={styles.cardBottomRow}>
          <Text style={styles.cardOutcome}>
            📍 {session.shotOutcome.outcomeDirection ?? '—'} ·{' '}
            {session.shotOutcome.ring === 0 ? 'Center' : session.shotOutcome.ring === 1 ? 'Ring 1' : session.shotOutcome.ring === 2 ? 'Ring 2' : 'Ring 3'}
          </Text>
          <Text style={styles.cardDate}>{dateStr} · {timeStr}</Text>
        </View>
      </View>
      <TouchableOpacity style={styles.deleteBtnCompact} onPress={handleDelete} activeOpacity={0.7}>
        <Text style={{ fontSize: 16 }}>🗑️</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

const GroupedSessionCard: React.FC<{
  group: GroupedSession;
  onShare: (group: GroupedSession) => void;
  onDelete: (sessionId: string) => void;
}> = ({ group, onShare, onDelete }) => {
  const navigation = useNavigation<any>();
  const date = new Date(group.timestamp);
  const dateStr = date.toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
  const timeStr = date.toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit',
  });

  const handleDelete = () => {
    Alert.alert(
      'Delete Session',
      `Delete entire practice session for ${group.studentName} with ${group.shots.length} shots?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => onDelete(group.sessionId) },
      ]
    );
  };

  return (
    <View style={styles.sessionCard}>
      <View style={styles.cardDetails}>
        <View style={styles.cardHeaderRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardShotNum}>🏌️‍♂️ {group.studentName}</Text>
            <Text style={styles.cardDate}>{dateStr} · {timeStr}</Text>
          </View>
          <View style={styles.cardActions}>
            <TouchableOpacity style={styles.shareBtn} onPress={() => onShare(group)} activeOpacity={0.7}>
              <Text style={styles.shareBtnText}>📤 Share</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.deleteBtnCompact} onPress={handleDelete} activeOpacity={0.7}>
              <Text style={{ fontSize: 16 }}>🗑️</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.shotsListContainer}>
          {group.shots.map((shot) => (
            <TouchableOpacity
              key={shot.id}
              style={styles.shotListItem}
              onPress={() => navigation.navigate('SessionDetail', { session: shot })}
              activeOpacity={0.7}
            >
              <View style={styles.shotListItemLeft}>
                <Text style={styles.shotListNum}>Shot #{shot.shotIntention.shotNumber}</Text>
                <Text style={styles.shotListClub}>🏒 {shot.shotIntention.club} · {shot.shotIntention.targetDistance} yds</Text>
              </View>
              <View style={styles.shotListItemRight}>
                <Text style={styles.shotListOutcome}>
                  📍 {shot.shotOutcome.outcomeDirection ?? '—'} · {shot.shotOutcome.ring === 0 ? 'Center' : `Ring ${shot.shotOutcome.ring}`}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
};

const SessionHistoryScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<RootStackParamList, 'History'>>();
  const routeStudentId = route.params?.studentId;

  const { resetSession } = useSession();
  const [sessions, setSessions] = useState<PracticeSession[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showStudentSuggestions, setShowStudentSuggestions] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const insets = useSafeAreaInsets();

  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [showCalendar, setShowCalendar] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const [shareFormat, setShareFormat] = useState<'pdf' | 'xl' | 'csv'>('pdf');
  const [sharingLoading, setSharingLoading] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Find all unique sessions of the selected student
  const studentSessions = selectedStudent
    ? Array.from(
        new Map(
          sessions
            .filter(s => s.studentId === selectedStudent.id)
            .map(s => [s.sessionId, s])
        ).values()
      ).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    : [];

  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  // Automatically select latest session when student changes
  useEffect(() => {
    if (studentSessions.length > 0) {
      const belongs = studentSessions.some(s => s.sessionId === activeSessionId);
      if (!activeSessionId || !belongs) {
        setActiveSessionId(studentSessions[0].sessionId);
      }
    } else {
      setActiveSessionId(null);
    }
  }, [selectedStudent, studentSessions, activeSessionId]);

  // Handle route studentId param
  useEffect(() => {
    if (routeStudentId && students.length > 0) {
      const student = students.find(s => s.id === routeStudentId);
      if (student) {
        setSelectedStudent(student);
        setSearch(student.name);
        setShowStudentSuggestions(false);
      }
    }
  }, [routeStudentId, students]);

  // Compute student shots and rows for the active session if a student is selected
  const studentShots = selectedStudent && activeSessionId
    ? sessions.filter(s => s.studentId === selectedStudent.id && s.sessionId === activeSessionId)
    : [];
  
  const sheetRows = selectedStudent
    ? Array.from({ length: 12 }, (_, i) => {
        const shotNum = i + 1;
        const shot = studentShots.find(s => s.shotIntention.shotNumber === shotNum);
        return shot || null;
      })
    : [];

  const selectedSessionObj = studentSessions.find(s => s.sessionId === activeSessionId);
  const latestDateStr = selectedSessionObj ? selectedSessionObj.timestamp : null;
  const currentSessionNumber = selectedSessionObj ? selectedSessionObj.sessionNumber ?? 1 : 1;

  const load = useCallback(async () => {
    setLoading(true);
    const [data, sts] = await Promise.all([getSessions(), getStudents()]);
    const sorted = [...data].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    setSessions(sorted);
    setStudents(sts);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const handleDeleteSession = async (sessionId: string) => {
    const shotsToDelete = sessions.filter(s => (s.sessionId || s.id) === sessionId);
    for (const shot of shotsToDelete) {
      await deleteSession(shot.id);
    }
    setSessions(prev => prev.filter(s => (s.sessionId || s.id) !== sessionId));
  };

  const handleShare = async () => {
    if (!selectedStudent) return;
    setSharingLoading(true);
    try {
      const studentName = selectedStudent.name;
      const cleanStudentName = studentName.replace(/[^a-zA-Z0-9]/g, '_');
      const latestTimestamp = latestDateStr || new Date().toISOString();

      if (shareFormat === 'csv') {
        const csvContent = generateCsv(studentName, sheetRows, latestTimestamp, currentSessionNumber);
        const filename = `${FileSystem.cacheDirectory}golf_practice_sheet_${cleanStudentName}.csv`;
        await FileSystem.writeAsStringAsync(filename, csvContent);
        await Sharing.shareAsync(filename, { mimeType: 'text/csv', dialogTitle: 'Share Practice Sheet CSV' });
      } else if (shareFormat === 'xl') {
        const htmlContent = generateHtml(studentName, sheetRows, latestTimestamp, currentSessionNumber);
        const filename = `${FileSystem.cacheDirectory}golf_practice_sheet_${cleanStudentName}.xls`;
        await FileSystem.writeAsStringAsync(filename, htmlContent);
        await Sharing.shareAsync(filename, { mimeType: 'application/vnd.ms-excel', dialogTitle: 'Share Practice Sheet Excel' });
      } else {
        // PDF format
        let isPrintAvailable = false;
        try {
          if ((globalThis as any).ExpoModules?.ExpoPrint) {
            isPrintAvailable = true;
          } else {
            const { requireNativeModule } = require('expo-modules-core');
            if (requireNativeModule('ExpoPrint')) {
              isPrintAvailable = true;
            }
          }
        } catch (e) {
          isPrintAvailable = false;
        }

        if (!isPrintAvailable) {
          Alert.alert(
            'Rebuild Required',
            'Sharing as PDF requires a native rebuild to link the new PDF module. Please rebuild the Android app (e.g. by stopping and restarting your build script). In the meantime, you can export using the XL or CSV options!',
            [{ text: 'OK' }]
          );
          return;
        }

        try {
          const Print = require('expo-print');
          const htmlContent = generateHtml(studentName, sheetRows, latestTimestamp, currentSessionNumber);
          const { uri } = await Print.printToFileAsync({ html: htmlContent });
          const filename = `${FileSystem.cacheDirectory}golf_practice_sheet_${cleanStudentName}.pdf`;
          await FileSystem.moveAsync({ from: uri, to: filename });
          await Sharing.shareAsync(filename, { mimeType: 'application/pdf', dialogTitle: 'Share Practice Sheet PDF' });
        } catch (printError: any) {
          Alert.alert('Error', 'Failed to generate PDF report.');
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to generate and share report.');
    } finally {
      setSharingLoading(false);
    }
  };

  const isSameDay = (d1: Date | null, d2: Date | null) => {
    if (!d1 || !d2) return false;
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  };

  const filteredSessions = sessions.filter(s => {
    if (selectedDate) {
      const sDate = new Date(s.timestamp);
      if (!isSameDay(sDate, selectedDate)) return false;
    }
    if (selectedStudent) {
      return s.studentId === selectedStudent.id;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      const student = students.find(st => st.id === s.studentId);
      return (
        student?.name.toLowerCase().includes(q) ||
        s.shotIntention.club?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const groupSessions = (flatShots: PracticeSession[], studentsList: Student[]): GroupedSession[] => {
    const groups: Record<string, GroupedSession> = {};
    
    flatShots.forEach(shot => {
      const sId = shot.sessionId || shot.id;
      const student = studentsList.find(st => st.id === shot.studentId);
      const studentName = student ? student.name : 'Unknown Student';
      
      if (!groups[sId]) {
        groups[sId] = {
          sessionId: sId,
          studentId: shot.studentId,
          studentName,
          timestamp: shot.timestamp,
          shots: [],
        };
      }
      groups[sId].shots.push(shot);
    });
    
    Object.values(groups).forEach(g => {
      g.shots.sort((a, b) => (a.shotIntention.shotNumber ?? 0) - (b.shotIntention.shotNumber ?? 0));
    });
    
    return Object.values(groups).sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  };

  const groupedSessions = groupSessions(filteredSessions, students);

  const filteredStudentSuggestions = search.trim()
    ? students.filter(s => s.name.toLowerCase().includes(search.toLowerCase()))
    : students;

  const handleNewSession = () => {
    resetSession(1, true); // start new session from shot 1
    navigation.navigate('Screen1');
  };

  const selectStudentFilter = (student: Student) => {
    setSelectedStudent(student);
    setSearch(student.name);
    setShowStudentSuggestions(false);
  };

  const clearFilter = () => {
    setSelectedStudent(null);
    setSearch('');
    setShowStudentSuggestions(false);
  };

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const getDaysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y: number, m: number) => new Date(y, m, 1).getDay();

  const daysInMonth = getDaysInMonth(year, month);
  const firstDayIndex = getFirstDayOfMonth(year, month);
  const prevMonthDays = getDaysInMonth(year, month - 1);

  const gridItems = [];
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    gridItems.push({ day, isCurrentMonth: false, date: new Date(year, month - 1, day) });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    gridItems.push({ day, isCurrentMonth: true, date: new Date(year, month, day) });
  }
  const totalCells = gridItems.length > 35 ? 42 : 35;
  const nextPadding = totalCells - gridItems.length;
  for (let day = 1; day <= nextPadding; day++) {
    gridItems.push({ day, isCurrentMonth: false, date: new Date(year, month + 1, day) });
  }

  const calendarRows = [];
  for (let i = 0; i < gridItems.length; i += 7) {
    calendarRows.push(gridItems.slice(i, i + 7));
  }

  const WEEK_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  return (
    <View style={styles.root}>
      <View style={{ height: insets.top, backgroundColor: '#000000' }} />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
          <Text style={styles.backIcon}>❮</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Session Log</Text>
        </View>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchBarRow}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search by student or club..."
            placeholderTextColor={Colors.textMuted}
            value={search}
            onChangeText={t => {
              setSearch(t);
              setSelectedStudent(null);
              setShowStudentSuggestions(t.length > 0);
            }}
            onFocus={() => setShowStudentSuggestions(search.length > 0)}
          />
          <TouchableOpacity
            style={[styles.calendarIconBtn, (showCalendar || selectedDate) && styles.calendarIconBtnActive]}
            onPress={() => setShowCalendar(!showCalendar)}
            activeOpacity={0.7}
          >
            <Text style={{ fontSize: 18 }}>📅</Text>
          </TouchableOpacity>
          {(search.length > 0 || selectedStudent !== null) && (
            <TouchableOpacity onPress={clearFilter}>
              <Text style={styles.clearBtn}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {students.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.studentChipsScroll}
            style={styles.studentChipsScrollContainer}
            keyboardShouldPersistTaps="handled"
          >
            <TouchableOpacity
              style={[styles.suggestionChip, selectedStudent === null && styles.suggestionChipActive]}
              onPress={() => {
                setSelectedStudent(null);
                setSearch('');
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.suggestionChipText, selectedStudent === null && { color: Colors.accent }]}>
                All Students
              </Text>
            </TouchableOpacity>
            {students.map(student => (
              <TouchableOpacity
                key={student.id}
                style={[styles.suggestionChip, selectedStudent?.id === student.id && styles.suggestionChipActive]}
                onPress={() => selectStudentFilter(student)}
                activeOpacity={0.7}
              >
                <Text style={styles.suggestionChipAvatar}>{student.name.charAt(0).toUpperCase()}</Text>
                <Text style={[styles.suggestionChipText, selectedStudent?.id === student.id && { color: Colors.accent }]}>
                  {student.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {showCalendar && (
          <View style={styles.calendarCard}>
            <View style={styles.calendarHeader}>
              <TouchableOpacity onPress={() => setCurrentMonth(new Date(year, month - 1, 1))} style={styles.calNavBtn}>
                <Text style={styles.calNavText}>❮</Text>
              </TouchableOpacity>
              <Text style={styles.calendarMonthTitle}>
                {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </Text>
              <TouchableOpacity onPress={() => setCurrentMonth(new Date(year, month + 1, 1))} style={styles.calNavBtn}>
                <Text style={styles.calNavText}>❯</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.weekDaysRow}>
              {WEEK_DAYS.map(day => (
                <Text key={day} style={styles.weekDayLabel}>{day}</Text>
              ))}
            </View>

            {calendarRows.map((row, rIdx) => (
              <View key={`row-${rIdx}`} style={styles.calendarGridRow}>
                {row.map((item, cIdx) => {
                  const isSelected = selectedDate ? isSameDay(item.date, selectedDate) : false;
                  const isToday = isSameDay(item.date, new Date());
                  return (
                    <TouchableOpacity
                      key={`cell-${cIdx}`}
                      style={[
                        styles.calendarCell,
                        isSelected && styles.calendarCellSelected,
                        isToday && !isSelected && styles.calendarCellToday,
                      ]}
                      onPress={() => {
                        setSelectedDate(item.date);
                        setShowCalendar(false);
                      }}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.calendarCellText,
                          !item.isCurrentMonth && styles.calendarCellTextMuted,
                          isSelected && styles.calendarCellTextSelected,
                        ]}
                      >
                        {item.day}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </View>
        )}

        {selectedDate && (
          <View style={styles.activeFiltersRow}>
            <View style={styles.filterPill}>
              <Text style={styles.filterPillText}>
                📅 {selectedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </Text>
              <TouchableOpacity onPress={() => setSelectedDate(null)} style={styles.filterPillClose}>
                <Text style={styles.filterPillCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {selectedStudent ? (
        studentSessions.length === 0 && !loading ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>⛳</Text>
            <Text style={styles.emptyTitle}>No sessions yet</Text>
            <Text style={styles.emptySubtitle}>
              {selectedStudent.name} has not recorded any practice sessions.
            </Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={[
              styles.reportContainer,
              {
                paddingLeft: Math.max(insets.left, Spacing.md),
                paddingRight: Math.max(insets.right, Spacing.md),
                paddingBottom: Math.max(insets.bottom, Spacing.xl),
              }
            ]}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={Colors.accent} />}
          >
            {/* 1. Student Profile Card */}
            <View style={styles.studentProfileCard}>
              <View style={styles.studentAvatar}>
                <Text style={styles.studentAvatarText}>
                  {selectedStudent.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View>
                <Text style={styles.studentNameText}>{selectedStudent.name}</Text>
                <Text style={styles.studentDateText}>
                  {latestDateStr
                    ? `Active Session: ${new Date(latestDateStr).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}`
                    : 'No sessions'}
                </Text>
              </View>
            </View>

            {/* 2. Session Selector Card */}
            <View style={styles.sessionSelectCard}>
              <Text style={styles.sessionSelectTitle}>Select Practice Session</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.sessionChipsRow}
              >
                {studentSessions.map((sess, idx) => {
                  const isActive = sess.sessionId === activeSessionId;
                  const sessNum = sess.sessionNumber ?? (studentSessions.length - idx);
                  return (
                    <TouchableOpacity
                      key={sess.sessionId}
                      style={[styles.sessionChip, isActive && styles.sessionChipActive]}
                      onPress={() => setActiveSessionId(sess.sessionId)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.sessionChipText,
                          isActive && styles.sessionChipTextActive,
                        ]}
                      >
                        Session {sessNum}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* 3. Export & Share Card */}
            <View style={styles.shareSection}>
              <Text style={styles.shareTitle}>Export & Share Report</Text>
              <View style={styles.shareRowInline}>
                <View style={styles.dropdownContainer}>
                  <TouchableOpacity
                    style={styles.dropdownSelector}
                    onPress={() => setDropdownOpen(!dropdownOpen)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.dropdownSelectorText}>
                      {shareFormat.toUpperCase()} Report
                    </Text>
                    <Text style={styles.dropdownArrow}>▼</Text>
                  </TouchableOpacity>
                  {dropdownOpen && (
                    <View style={styles.dropdownList}>
                      {(['pdf', 'xl', 'csv'] as const).map((fmt) => (
                        <TouchableOpacity
                          key={fmt}
                          style={[
                            styles.dropdownItem,
                            shareFormat === fmt && styles.dropdownItemActive,
                          ]}
                          onPress={() => {
                            setShareFormat(fmt);
                            setDropdownOpen(false);
                          }}
                          activeOpacity={0.7}
                        >
                          <Text
                            style={[
                              styles.dropdownItemText,
                              shareFormat === fmt && styles.dropdownItemTextActive,
                            ]}
                          >
                            {fmt.toUpperCase()} Format
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
                <TouchableOpacity
                  style={styles.shareIconButton}
                  onPress={handleShare}
                  disabled={sharingLoading}
                  activeOpacity={0.7}
                >
                  {sharingLoading ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.shareIconOnly}>📤</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* 4. Practice Grid Table Card */}
            <View style={styles.tableCard}>
              <Text style={styles.tableTitle}>Practice Grid (Shots 1-12)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={true} style={styles.tableScroll}>
                <View style={styles.tableContainer}>
                  {/* Header Row 1 */}
                  <View style={styles.tableHeaderRow}>
                    <View style={[styles.tableCellHeader, { width: 35 }]} />
                    <View style={[styles.tableSectionHeader, { width: 100 }]}>
                      <Text style={styles.headerTextBold}>1. Shot Intention</Text>
                    </View>
                    <View style={[styles.tableSectionHeader, { width: 155 }]}>
                      <Text style={styles.headerTextBold}>2. Pre-Shot Routine</Text>
                    </View>
                    <View style={[styles.tableSectionHeader, { width: 165 }]}>
                      <Text style={styles.headerTextBold}>3. During Shot</Text>
                    </View>
                    <View style={[styles.tableSectionHeader, { width: 135 }]}>
                      <Text style={styles.headerTextBold}>4. Outcome</Text>
                    </View>
                  </View>

                  {/* Header Row 2 */}
                  <View style={styles.tableHeaderRow}>
                    <View style={[styles.tableCellHeader, { width: 35 }]}>
                      <Text style={styles.headerText}>Shot</Text>
                    </View>
                    <View style={[styles.tableCellHeader, { width: 55, borderLeftWidth: 1, borderLeftColor: Colors.borderLight }]}>
                      <Text style={styles.headerText}>Dist (yd)</Text>
                    </View>
                    <View style={[styles.tableCellHeader, { width: 45 }]}>
                      <Text style={styles.headerText}>Club</Text>
                    </View>
                    <View style={[styles.tableCellHeader, { width: 50, borderLeftWidth: 1, borderLeftColor: Colors.borderLight }]}>
                      <Text style={styles.headerText}>Grip</Text>
                    </View>
                    <View style={[styles.tableCellHeader, { width: 55 }]}>
                      <Text style={styles.headerText}>Align</Text>
                    </View>
                    <View style={[styles.tableCellHeader, { width: 50 }]}>
                      <Text style={styles.headerText}>Stance</Text>
                    </View>
                    <View style={[styles.tableCellHeader, { width: 55, borderLeftWidth: 1, borderLeftColor: Colors.borderLight }]}>
                      <Text style={styles.headerText}>Back</Text>
                    </View>
                    <View style={[styles.tableCellHeader, { width: 55 }]}>
                      <Text style={styles.headerText}>Hold</Text>
                    </View>
                    <View style={[styles.tableCellHeader, { width: 55 }]}>
                      <Text style={styles.headerText}>Cont</Text>
                    </View>
                    <View style={[styles.tableCellHeader, { width: 60, borderLeftWidth: 1, borderLeftColor: Colors.borderLight }]}>
                      <Text style={styles.headerText}>Ring</Text>
                    </View>
                    <View style={[styles.tableCellHeader, { width: 75 }]}>
                      <Text style={styles.headerText}>Dir</Text>
                    </View>
                  </View>

                  {/* Data Rows */}
                  {sheetRows.map((shot, idx) => {
                    const shotNum = idx + 1;
                    if (shot) {
                      const gripColor = shot.preShotRoutine.grip ? RATING_COLOR[shot.preShotRoutine.grip] : Colors.textPrimary;
                      const alignColor = shot.preShotRoutine.alignment ? RATING_COLOR[shot.preShotRoutine.alignment] : Colors.textPrimary;
                      const stanceColor = shot.preShotRoutine.stance ? RATING_COLOR[shot.preShotRoutine.stance] : Colors.textPrimary;
                      const backColor = shot.duringShot.backswingComplete ? RATING_COLOR[shot.duringShot.backswingComplete] : Colors.textPrimary;
                      const holdColor = shot.duringShot.holdFinish ? RATING_COLOR[shot.duringShot.holdFinish] : Colors.textPrimary;
                      const contColor = shot.duringShot.divotContact ? RATING_COLOR[shot.duringShot.divotContact] : Colors.textPrimary;
                      
                      const ringVal = shot.shotOutcome.ring;
                      const ringText = ringVal === 0 ? 'Center' : ringVal !== null ? `Ring ${ringVal}` : '—';
                      const ringColor = RING_COLOR_MAP[ringVal ?? 3] || Colors.textPrimary;

                      return (
                        <View key={shot.id || idx} style={styles.tableRow}>
                          <View style={[styles.tableCell, { width: 35 }]}>
                            <Text style={styles.cellTextBold}>{shotNum}</Text>
                          </View>
                          <View style={[styles.tableCell, { width: 55 }]}>
                            <Text style={styles.cellText}>{shot.shotIntention.targetDistance ?? '—'}</Text>
                          </View>
                          <View style={[styles.tableCell, { width: 45 }]}>
                            <Text style={styles.cellText}>{shot.shotIntention.club ?? '—'}</Text>
                          </View>
                          <View style={[styles.tableCell, { width: 50 }]}>
                            <Text style={[styles.cellTextRating, { color: gripColor }]}>{shot.preShotRoutine.grip ?? '—'}</Text>
                          </View>
                          <View style={[styles.tableCell, { width: 55 }]}>
                            <Text style={[styles.cellTextRating, { color: alignColor }]}>{shot.preShotRoutine.alignment ?? '—'}</Text>
                          </View>
                          <View style={[styles.tableCell, { width: 50 }]}>
                            <Text style={[styles.cellTextRating, { color: stanceColor }]}>{shot.preShotRoutine.stance ?? '—'}</Text>
                          </View>
                          <View style={[styles.tableCell, { width: 55 }]}>
                            <Text style={[styles.cellTextRating, { color: backColor }]}>{shot.duringShot.backswingComplete ?? '—'}</Text>
                          </View>
                          <View style={[styles.tableCell, { width: 55 }]}>
                            <Text style={[styles.cellTextRating, { color: holdColor }]}>{shot.duringShot.holdFinish ?? '—'}</Text>
                          </View>
                          <View style={[styles.tableCell, { width: 55 }]}>
                            <Text style={[styles.cellTextRating, { color: contColor }]}>{shot.duringShot.divotContact ?? '—'}</Text>
                          </View>
                          <View style={[styles.tableCell, { width: 60 }]}>
                            <Text style={[styles.cellTextRating, { color: ringColor }]}>{ringText}</Text>
                          </View>
                          <View style={[styles.tableCell, { width: 75, borderRightWidth: 0 }]}>
                            <Text style={styles.cellText}>{shot.shotOutcome.outcomeDirection ?? '—'}</Text>
                          </View>
                        </View>
                      );
                    } else {
                      return (
                        <View key={`empty-${idx}`} style={styles.tableRow}>
                          <View style={[styles.tableCell, { width: 35 }]}>
                            <Text style={styles.cellTextBold}>{shotNum}</Text>
                          </View>
                          <View style={[styles.tableCell, { width: 55 }]}><Text style={styles.cellText}>—</Text></View>
                          <View style={[styles.tableCell, { width: 45 }]}><Text style={styles.cellText}>—</Text></View>
                          <View style={[styles.tableCell, { width: 50 }]}><Text style={styles.cellText}>—</Text></View>
                          <View style={[styles.tableCell, { width: 55 }]}><Text style={styles.cellText}>—</Text></View>
                          <View style={[styles.tableCell, { width: 50 }]}><Text style={styles.cellText}>—</Text></View>
                          <View style={[styles.tableCell, { width: 55 }]}><Text style={styles.cellText}>—</Text></View>
                          <View style={[styles.tableCell, { width: 55 }]}><Text style={styles.cellText}>—</Text></View>
                          <View style={[styles.tableCell, { width: 55 }]}><Text style={styles.cellText}>—</Text></View>
                          <View style={[styles.tableCell, { width: 60 }]}><Text style={styles.cellText}>—</Text></View>
                          <View style={[styles.tableCell, { width: 75, borderRightWidth: 0 }]}><Text style={styles.cellText}>—</Text></View>
                        </View>
                      );
                    }
                  })}
                </View>
              </ScrollView>
            </View>

            {/* 5. SVG Outcome Target Map Card */}
            <View style={styles.diagramCard}>
              <Text style={styles.diagramTitle}>Outcome Target Map</Text>
              <Svg width={280} height={280} viewBox="0 0 280 280">
                <Circle cx="140" cy="140" r="134" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth={1} />
                
                <Line x1="140" y1="6" x2="140" y2="274" stroke="#CBD5E1" strokeDasharray="4" />
                <Line x1="6" y1="140" x2="274" y2="140" stroke="#CBD5E1" strokeDasharray="4" />
                <Line x1="45" y1="45" x2="235" y2="235" stroke="#CBD5E1" strokeDasharray="4" />
                <Line x1="45" y1="235" x2="235" y2="45" stroke="#CBD5E1" strokeDasharray="4" />
                
                <Circle cx="140" cy="140" r="130" fill="none" stroke="#EF4444" strokeWidth={1.5} />
                <Circle cx="140" cy="140" r="100" fill="none" stroke="#F59E0B" strokeWidth={1.5} />
                <Circle cx="140" cy="140" r="60" fill="none" stroke="#22C55E" strokeWidth={1.5} />
                <Circle cx="140" cy="140" r="24" fill={Colors.targetCenter} stroke={Colors.targetCenter} strokeWidth={1.5} />
                
                <SvgText x="140" y="144" textAnchor="middle" fontSize="10" fontFamily="sans-serif" fontWeight="700" fill="#FFFFFF">PIN</SvgText>
                
                <SvgText x="140" y="22" textAnchor="middle" fontSize="8" fontFamily="sans-serif" fontWeight="700" fill="#64748B">LONG</SvgText>
                <SvgText x="140" y="266" textAnchor="middle" fontSize="8" fontFamily="sans-serif" fontWeight="700" fill="#64748B">SHORT</SvgText>
                <SvgText x="22" y="143" textAnchor="middle" fontSize="8" fontFamily="sans-serif" fontWeight="700" fill="#64748B">LEFT</SvgText>
                <SvgText x="258" y="143" textAnchor="middle" fontSize="8" fontFamily="sans-serif" fontWeight="700" fill="#64748B">RIGHT</SvgText>

                <SvgText x="220" y="62" textAnchor="middle" fontSize="8" fontFamily="sans-serif" fontWeight="700" fill="#64748B">LONG RIGHT</SvgText>
                <SvgText x="60" y="62" textAnchor="middle" fontSize="8" fontFamily="sans-serif" fontWeight="700" fill="#64748B">LONG LEFT</SvgText>
                <SvgText x="220" y="224" textAnchor="middle" fontSize="8" fontFamily="sans-serif" fontWeight="700" fill="#64748B">SHORT RIGHT</SvgText>
                <SvgText x="60" y="224" textAnchor="middle" fontSize="8" fontFamily="sans-serif" fontWeight="700" fill="#64748B">SHORT LEFT</SvgText>
                
                {sheetRows
                  .map(s => {
                    if (!s) return null;
                    if (s.shotOutcome.impactPoint && typeof s.shotOutcome.impactPoint.x === 'number' && typeof s.shotOutcome.impactPoint.y === 'number') {
                      return s.shotOutcome.impactPoint;
                    }
                    const ring = s.shotOutcome.ring;
                    const dir = s.shotOutcome.outcomeDirection;
                    if (ring === null) return null;
                    if (ring === 0) return { x: 140, y: 140 };
                    if (!dir) return null;
                    
                    const radii = [0, 42, 80, 115];
                    const r = radii[ring];
                    
                    const angles: Record<string, number> = {
                      'Long': -90,
                      'Long Left': -135,
                      'Left': 180,
                      'Short Left': 135,
                      'Short': 90,
                      'Short Right': 45,
                      'Right': 0,
                      'Long Right': -45,
                      'Center': 0,
                    };
                    const angleDeg = angles[dir] ?? 0;
                    const angleRad = (angleDeg * Math.PI) / 180;
                    return {
                      x: 140 + r * Math.cos(angleRad),
                      y: 140 + r * Math.sin(angleRad),
                    };
                  })
                  .filter((p): p is { x: number; y: number } => p !== null && p !== undefined)
                  .map((p, idx) => (
                    <Circle key={idx} cx={p.x} cy={p.y} r="6.5" fill="#22C55E" stroke="#FFFFFF" strokeWidth={2} />
                  ))
                }
              </Svg>
              <View style={styles.diagramLegend}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: Colors.targetCenter }]} />
                  <Text style={styles.legendLabel}>Center = Perfect</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: Colors.targetRing1 }]} />
                  <Text style={styles.legendLabel}>Ring 1 = Very Close</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: Colors.targetRing2 }]} />
                  <Text style={styles.legendLabel}>Ring 2 = Acceptable Miss</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: Colors.targetRing3 }]} />
                  <Text style={styles.legendLabel}>Ring 3 = Poor Miss</Text>
                </View>
              </View>
            </View>
          </ScrollView>
        )
      ) : (
        filteredSessions.length === 0 && !loading ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>⛳</Text>
            <Text style={styles.emptyTitle}>
              {search || selectedDate ? 'No matches found' : 'No sessions yet'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {search || selectedDate
                ? 'Try a different filter or search term.'
                : 'Complete your first practice session to see it here.'}
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredSessions}
            keyExtractor={s => s.id}
            contentContainerStyle={[
              styles.listContent,
              {
                paddingLeft: Math.max(insets.left, Spacing.lg),
                paddingRight: Math.max(insets.right, Spacing.lg),
                paddingBottom: Math.max(insets.bottom, Spacing.lg),
              }
            ]}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={Colors.accent} />}
            renderItem={({ item }) => {
              const shot = item as any;
              const student = students.find(st => st.id === shot.studentId);
              const name = student ? student.name : 'Unknown Student';
              return (
                <FlatShotCard
                  session={shot}
                  studentName={name}
                  onDelete={async (id) => {
                    await deleteSession(id);
                    setSessions(prev => prev.filter(s => s.id !== id));
                  }}
                />
              );
            }}
          />
        )
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.card,
    gap: Spacing.md,
  },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backIcon: { fontSize: 22, color: Colors.textSecondary },
  headerCenter: { flex: 1 },
  headerTitle: { ...Typography.headingLarge, color: Colors.textPrimary },
  searchContainer: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.xs,
  },
  searchBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardElevated,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  searchIcon: { fontSize: 16 },
  searchInput: { flex: 1, ...Typography.bodyMedium, color: Colors.textPrimary },
  clearBtn: { fontSize: 14, color: Colors.textMuted, padding: 4 },
  calendarIconBtn: {
    padding: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  calendarIconBtnActive: {
    backgroundColor: Colors.accentGlow,
  },
  suggestionList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    paddingTop: Spacing.xs,
  },
  studentChipsScrollContainer: {
    maxHeight: 50,
    marginTop: Spacing.xs,
  },
  studentChipsScroll: {
    flexDirection: 'row',
    gap: Spacing.xs,
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    backgroundColor: Colors.cardElevated,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  suggestionChipActive: { borderColor: Colors.accent, backgroundColor: Colors.accent + '15' },
  suggestionChipAvatar: { ...Typography.caption, fontWeight: '800', color: Colors.accent },
  suggestionChipText: { ...Typography.bodySmall, color: Colors.textSecondary, fontWeight: '600' },
  listContent: { padding: Spacing.lg, gap: Spacing.md },
  
  calendarCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: Spacing.xs,
    ...Shadow.small,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  calendarMonthTitle: {
    ...Typography.headingMedium,
    color: Colors.textPrimary,
  },
  calNavBtn: {
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.cardElevated,
  },
  calNavText: {
    color: Colors.textSecondary,
    fontWeight: '700',
  },
  weekDaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: Spacing.xs,
  },
  weekDayLabel: {
    width: 32,
    textAlign: 'center',
    ...Typography.caption,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  calendarGridRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 2,
  },
  calendarCell: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: BorderRadius.full,
  },
  calendarCellSelected: {
    backgroundColor: Colors.accent,
  },
  calendarCellToday: {
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  calendarCellText: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
  },
  calendarCellTextMuted: {
    color: Colors.textMuted,
    opacity: 0.5,
  },
  calendarCellTextSelected: {
    color: Colors.white,
    fontWeight: '700',
  },
  activeFiltersRow: {
    flexDirection: 'row',
    paddingTop: Spacing.xs,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.accentGlow,
    borderColor: Colors.accent,
    borderWidth: 1,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    gap: Spacing.xs,
  },
  filterPillText: {
    ...Typography.bodySmall,
    color: Colors.accentDark,
    fontWeight: '600',
  },
  filterPillClose: {
    backgroundColor: Colors.accent,
    width: 14,
    height: 14,
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterPillCloseText: {
    color: Colors.white,
    fontSize: 9,
    fontWeight: '800',
  },

  // Grouped Session card
  sessionCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.small,
  },
  // Flat Session card
  flatSessionCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.small,
  },
  scoreBadge: {
    width: 50, height: 50, borderRadius: 25, borderWidth: 2.5,
    alignItems: 'center', justifyContent: 'center',
  },
  scoreBadgeText: { fontSize: 16, fontWeight: '800' },
  cardDetails: { flex: 1, gap: Spacing.xs },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardShotNum: { ...Typography.headingSmall, color: Colors.textPrimary, fontWeight: '700' },
  cardStudentName: { ...Typography.bodyLarge, color: Colors.accent, fontWeight: '600' },
  cardInfoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  cardClub: { ...Typography.bodySmall, color: Colors.textSecondary },
  cardDistance: { ...Typography.bodySmall, color: Colors.gold, fontWeight: '600' },
  cardBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  cardOutcome: { ...Typography.bodySmall, color: Colors.textSecondary },
  cardDate: { ...Typography.caption, color: Colors.textMuted },
  
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: Spacing.sm,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  shareBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    ...Shadow.small,
  },
  shareBtnText: {
    ...Typography.bodySmall,
    color: Colors.white,
    fontWeight: '700',
  },
  deleteBtnCompact: {
    padding: 6,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.uglyBg,
  },
  shotsListContainer: {
    gap: Spacing.xs,
  },
  shotListItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.cardElevated,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  shotListItemLeft: {
    gap: 2,
  },
  shotListNum: {
    ...Typography.bodyMedium,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  shotListClub: {
    ...Typography.bodySmall,
    color: Colors.textSecondary,
  },
  shotListItemRight: {
    alignItems: 'flex-end',
  },
  shotListOutcome: {
    ...Typography.bodySmall,
    color: Colors.accentDark,
    fontWeight: '600',
  },

  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.md, padding: Spacing.xxxl },
  emptyEmoji: { fontSize: 64 },
  emptyTitle: { ...Typography.headingLarge, color: Colors.textPrimary },
  emptySubtitle: { ...Typography.bodyMedium, color: Colors.textSecondary, textAlign: 'center' },
  startBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: Spacing.xxxl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.md,
    ...Shadow.accent,
  },
  startBtnText: { ...Typography.headingSmall, color: Colors.background, fontWeight: '700' },
  
  // Student report layout
  reportContainer: {
    padding: Spacing.md,
    gap: Spacing.lg,
  },
  studentProfileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
    ...Shadow.small,
  },
  studentAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.accent + '22',
    borderWidth: 2,
    borderColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  studentAvatarText: { ...Typography.headingLarge, color: Colors.accent, fontWeight: '800' },
  studentNameText: { ...Typography.headingLarge, color: Colors.textPrimary },
  studentDateText: { ...Typography.caption, color: Colors.textMuted, marginTop: 2 },

  // Session selector card and chips
  sessionSelectCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
    ...Shadow.small,
  },
  sessionSelectTitle: { ...Typography.headingSmall, color: Colors.textPrimary, fontWeight: '700' },
  sessionChipsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingVertical: 4,
  },
  sessionChip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.cardElevated,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sessionChipActive: {
    borderColor: Colors.accent,
    backgroundColor: Colors.accent + '15',
  },
  sessionChipText: {
    ...Typography.bodyMedium,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  sessionChipTextActive: {
    color: Colors.accent,
    fontWeight: '700',
  },

  // Format selector and share button
  shareSection: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
    ...Shadow.small,
  },
  shareTitle: { ...Typography.headingSmall, color: Colors.textPrimary, fontWeight: '700' },
  shareRowInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    zIndex: 1000,
  },
  dropdownContainer: {
    flex: 1,
    position: 'relative',
    zIndex: 1000,
  },
  dropdownSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.cardElevated,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
  },
  dropdownSelectorText: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  dropdownArrow: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  dropdownList: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    backgroundColor: Colors.cardElevated,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    ...Shadow.medium,
    zIndex: 2000,
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  dropdownItemActive: {
    backgroundColor: Colors.accent + '15',
  },
  dropdownItemText: {
    ...Typography.bodyMedium,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  dropdownItemTextActive: {
    color: Colors.accent,
    fontWeight: '700',
  },
  shareIconButton: {
    backgroundColor: Colors.accent,
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadow.accent,
  },
  shareIconOnly: {
    fontSize: 20,
    color: Colors.white,
  },

  // Scrollable report table
  tableCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.medium,
  },
  tableTitle: { ...Typography.headingSmall, color: Colors.textPrimary, fontWeight: '700', marginBottom: Spacing.sm },
  tableScroll: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tableContainer: {
    flexDirection: 'column',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: Colors.cardElevated,
    borderBottomWidth: 1.5,
    borderBottomColor: Colors.borderLight,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    alignItems: 'center',
    backgroundColor: Colors.white,
  },
  tableCellHeader: {
    paddingVertical: 8,
    paddingHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tableSectionHeader: {
    paddingVertical: 6,
    paddingHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'center',
    borderLeftWidth: 1,
    borderLeftColor: Colors.borderLight,
  },
  tableCell: {
    paddingVertical: 10,
    paddingHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  headerText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  headerTextBold: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  cellText: {
    ...Typography.bodySmall,
    fontSize: 11,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  cellTextBold: {
    ...Typography.bodySmall,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  cellTextRating: {
    ...Typography.bodySmall,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },

  // Outcome target map card
  diagramCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    gap: Spacing.md,
    ...Shadow.medium,
  },
  diagramTitle: {
    ...Typography.headingSmall,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  diagramLegend: {
    flexDirection: 'row',
    gap: Spacing.md,
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
});

export default SessionHistoryScreen;

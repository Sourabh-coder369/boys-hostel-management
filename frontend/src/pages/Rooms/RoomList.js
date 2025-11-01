import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaPlus, FaBed, FaUsers, FaDoorOpen } from 'react-icons/fa';
import api from '../../utils/api';
import { toast } from 'react-toastify';
import styles from './RoomList.module.css';

const RoomList = () => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    try {
      setLoading(true);
      const response = await api.get('/rooms');
      const payload = response.data?.data;
      const list = Array.isArray(payload) ? payload : payload?.rooms;
      setRooms(Array.isArray(list) ? list : []);
    } catch (error) {
      toast.error('Failed to load rooms');
    } finally {
      setLoading(false);
    }
  };

  const getOccupancyColor = (occupied, capacity) => {
    const percent = (occupied / capacity) * 100;
    if (percent === 100) return styles.full;
    if (percent >= 75) return styles.almostFull;
    if (percent >= 50) return styles.halfFull;
    return styles.available;
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1>Rooms & Beds</h1>
          <p>Manage room allocations and bed assignments</p>
        </div>
        <Link to="/rooms/add" className={styles.addButton}>
          <FaPlus /> Add Room
        </Link>
      </div>

      {loading ? (
        <div className={styles.loading}>Loading rooms...</div>
      ) : (
        <div className={styles.roomGrid}>
          {rooms.map(room => (
            <Link
              key={room.id}
              to={`/rooms/${room.id}`}
              className={`${styles.roomCard} ${getOccupancyColor(room.occupied, room.capacity)}`}
            >
              <div className={styles.roomHeader}>
                <div className={styles.roomNumber}>
                  <FaDoorOpen /> Room {room.room_no}
                </div>
              </div>

              <div className={styles.occupancy}>
                <div className={styles.occupancyBar}>
                  <div 
                    className={styles.occupancyFill}
                    style={{ 
                      width: `${(room.occupied / room.capacity) * 100}%` 
                    }}
                  ></div>
                </div>
                <div className={styles.occupancyText}>
                  <FaBed /> {room.occupied} / {room.capacity} beds occupied
                </div>
              </div>

              <div className={styles.roomFooter}>
                <div className={styles.stat}>
                  <FaUsers />
                  <span>{room.capacity} Capacity</span>
                </div>
                <div className={styles.available}>
                  {room.capacity - room.occupied} Available
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default RoomList;

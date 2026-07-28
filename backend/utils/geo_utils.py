import math


def haversine_distance_m(lat1, lng1, lat2, lng2):
    """Jarak antara dua titik koordinat (lat, lng) dalam meter, memakai rumus
    Haversine. Dipakai untuk geofencing: memastikan absen dilakukan dari
    dalam radius kantor/gedung, bukan dari lokasi sembarangan."""
    R = 6371000  # radius bumi rata-rata, dalam meter

    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lng2 - lng1)

    a = (
        math.sin(d_phi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    return R * c
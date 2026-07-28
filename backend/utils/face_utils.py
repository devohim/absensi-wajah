import math


def euclidean_distance(desc_a, desc_b):
    """Jarak Euclidean antara dua face descriptor (masing-masing list 128 angka).
    Semakin kecil nilainya, semakin mirip dua wajah tersebut."""
    if len(desc_a) != len(desc_b):
        raise ValueError("Panjang descriptor tidak sama")
    return math.sqrt(sum((a - b) ** 2 for a, b in zip(desc_a, desc_b)))

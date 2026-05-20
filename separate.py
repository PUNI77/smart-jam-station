import subprocess
import os

print("--- AI Separator Script Started! ---")

def separate_song(input_file_path):
    print(f"Loading High-Quality AI Model and analyzing '{input_file_path}'...")
    print("🎸 Un-baking with --shifts=2 (This will take a little longer...)")
    
    command = [
        "demucs", 
        "-n", "htdemucs_ft", 
        "--shifts=2",
        input_file_path
    ]

    try:
        subprocess.run(command, check=True)
        print("\n✅ Success! Check the 'separated' folder for your pristine isolated tracks.")
    except Exception as e:
        print(f"\n❌ Error: {e}")

if __name__ == "__main__":
    test_song = "test_song.mp3" 
    
    if os.path.exists(test_song):
        separate_song(test_song)
    else:
        print(f"I cannot find the song! Please make sure you have an MP3 named '{test_song}' in this folder.")
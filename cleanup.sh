#!/bin/bash

echo "🧹 Starting system cleanup..."
echo "---------------------------------------------------"
echo "📊 Storage BEFORE cleanup:"
df -H / | awk 'NR==2 {printf "   💾 Total: %s | 🟢 Free: %s\n", $2, $4}'
echo "---------------------------------------------------"

# Ask for permission to continue the overall script
read -p "🚀 Do you want to continue with the cleanup process? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]
then
    echo "   🛑 Cleanup aborted!"
    exit 0
fi

echo "---------------------------------------------------"
echo "📦 1. Clearing package manager caches..."
npm cache clean --force
yarn cache clean

echo "---------------------------------------------------"
# Ask for permission before cleaning Derived Data
read -p "🍎 2. Do you want to clear Xcode Derived Data? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]
then
    echo "   Clearing Xcode Derived Data..."
    rm -rf ~/Library/Developer/Xcode/DerivedData/*
else
    echo "   ⏭️  Skipping Xcode Derived Data cleanup."
fi

echo "---------------------------------------------------"
echo "📱 3. Cleaning up unavailable iOS Simulators..."
xcrun simctl delete unavailable

echo "---------------------------------------------------"
# Ask for permission before cleaning Simulator Caches
read -p "🗑️  4. Do you want to clear Simulator caches? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]
then
    echo "   Clearing Simulator caches..."
    rm -rf ~/Library/Developer/CoreSimulator/Caches/*
else
    echo "   ⏭️  Skipping Simulator caches cleanup."
fi

echo "---------------------------------------------------"
echo "🍫 5. Clearing CocoaPods cache..."
pod cache clean --all

echo "---------------------------------------------------"
# Ask for permission before cleaning Gradle
read -p "🤖 6. Do you want to clear Gradle caches? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]
then
    echo "   Clearing Gradle caches..."
    rm -rf ~/.gradle/caches/
else
    echo "   ⏭️  Skipping Gradle cache cleanup."
fi

echo "---------------------------------------------------"
echo "🍺 7. Running Brew cleanup..."
brew cleanup

echo "📂 8. Deleting Old Archives / Device Support"
echo "Opening folder in Finder... (Delete what you don't need manually)"
open ~/Library/Developer/Xcode/iOS\ DeviceSupport/

echo "📂 8. Deleting Android System Images"
echo "Opening folder in Finder... (Delete what you don't need manually)"
open ~/Library/Android/sdk/system-images

echo "---------------------------------------------------"
echo "✅ Cleanup script finished!"
echo "📊 Storage AFTER cleanup:"
df -H / | awk 'NR==2 {printf "   💾 Total: %s | 🟢 Free: %s\n", $2, $4}'
echo "---------------------------------------------------"
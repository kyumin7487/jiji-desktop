on run argv
 set dest to item 1 of argv
 set expectedID to item 2 of argv
 if application id "com.apple.Music" is not running then return "none"
 set f to missing value
 try
  tell application id "com.apple.Music"
   set t to current track
   if (persistent ID of t as text) is not expectedID then return "none"
   if (count of artworks of t) is 0 then return "none"
   set artworkBytes to raw data of artwork 1 of t
  end tell
  set f to open for access (POSIX file dest) with write permission
  set eof f to 0
  write artworkBytes to f
  close access f
  return "ok"
 on error
  if f is not missing value then
   try
    close access f
   end try
  end if
  return "none"
 end try
end run

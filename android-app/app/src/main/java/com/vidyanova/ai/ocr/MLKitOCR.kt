package com.vidyanova.ai.ocr

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import android.util.Log
import androidx.exifinterface.media.ExifInterface
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.devanagari.DevanagariTextRecognizerOptions
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.InputStream
import java.util.concurrent.TimeUnit

class MLKitOCR {

    private val devanagariRecognizer by lazy {
        TextRecognition.getClient(DevanagariTextRecognizerOptions.Builder().build())
    }

    private val latinRecognizer by lazy {
        TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
    }

    suspend fun extractText(context: Context, imageUri: Uri): String = withContext(Dispatchers.IO) {
        var extractedText = ""

        try {
            val inputImage = InputImage.fromFilePath(context, imageUri)

            // Process with Latin (English, Math, Numbers) and Devanagari (Hindi) recognizers
            val latinTask = latinRecognizer.process(inputImage)
            val latinText = Tasks.await(latinTask, 12, TimeUnit.SECONDS).text.trim()

            val devTask = devanagariRecognizer.process(inputImage)
            val devText = Tasks.await(devTask, 12, TimeUnit.SECONDS).text.trim()

            extractedText = when {
                latinText.isNotBlank() && devText.isNotBlank() -> {
                    if (latinText == devText) latinText else "$latinText\n$devText"
                }
                devText.isNotBlank() -> devText
                else -> latinText
            }
        } catch (e: Exception) {
            Log.w(TAG, "InputImage.fromFilePath failed, attempting bitmap fallback: ${e.message}")
            val bitmap = loadAndRotateBitmap(context, imageUri)
            if (bitmap != null) {
                try {
                    val inputImage = InputImage.fromBitmap(bitmap, 0)
                    val task = devanagariRecognizer.process(inputImage)
                    extractedText = Tasks.await(task, 12, TimeUnit.SECONDS).text.trim()
                } catch (ex: Exception) {
                    Log.e(TAG, "Fallback OCR failed: ${ex.message}", ex)
                } finally {
                    bitmap.recycle()
                }
            }
        }

        Log.i(TAG, "OCR extracted ${extractedText.length} characters.")
        extractedText
    }

    private fun loadAndRotateBitmap(context: Context, uri: Uri): Bitmap? {
        return try {
            var inputStream: InputStream? = context.contentResolver.openInputStream(uri)
            val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            BitmapFactory.decodeStream(inputStream, null, options)
            inputStream?.close()

            val maxDim = 2048
            var sampleSize = 1
            while (options.outWidth / sampleSize > maxDim || options.outHeight / sampleSize > maxDim) {
                sampleSize *= 2
            }

            inputStream = context.contentResolver.openInputStream(uri)
            val decodeOptions = BitmapFactory.Options().apply { inSampleSize = sampleSize }
            val sampledBitmap = BitmapFactory.decodeStream(inputStream, null, decodeOptions)
            inputStream?.close()

            if (sampledBitmap == null) return null

            val exifInputStream = context.contentResolver.openInputStream(uri)
            val exif = exifInputStream?.let { ExifInterface(it) }
            val orientation = exif?.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
                ?: ExifInterface.ORIENTATION_NORMAL
            exifInputStream?.close()

            val matrix = Matrix()
            when (orientation) {
                ExifInterface.ORIENTATION_ROTATE_90 -> matrix.postRotate(90f)
                ExifInterface.ORIENTATION_ROTATE_180 -> matrix.postRotate(180f)
                ExifInterface.ORIENTATION_ROTATE_270 -> matrix.postRotate(270f)
            }

            if (!matrix.isIdentity) {
                Bitmap.createBitmap(sampledBitmap, 0, 0, sampledBitmap.width, sampledBitmap.height, matrix, true)
            } else {
                sampledBitmap
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error loading/rotating bitmap: ${e.message}", e)
            null
        }
    }

    companion object {
        private const val TAG = "MLKitOCR"
    }
}
